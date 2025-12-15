require('dotenv').config();

const sequelize = require('../config');
const OrderWarehouseTracking = sequelize.models.OrderWarehouseTracking;
const Order = sequelize.models.Order;
const Warehouse = sequelize.models.Warehouse;
const History = sequelize.models.History;
const Employee = sequelize.models.Employee;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');

/**
 * Ghi nhận đơn hàng đã đến kho
 * @param {string} orderId - ID đơn hàng
 * @param {number} warehouseId - ID kho nhận hàng
 * @param {number} employeeId - ID nhân viên xác nhận
 * @param {string} note - Ghi chú
 */
const receiveOrderAtWarehouseService = async (orderId, warehouseId, employeeId, note = null) => {
    const transaction = await sequelize.transaction();

    try {
        // Kiểm tra đơn hàng và kho tồn tại
        const order = await Order.findOne({ where: { id: orderId } });
        if (!order) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Không tìm thấy đơn hàng',
                status: 404,
            };
        }

        const warehouse = await Warehouse.findOne({ where: { id: warehouseId } });
        if (!warehouse) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Không tìm thấy kho',
                status: 404,
            };
        }

        if (!warehouse.is_active) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: `Kho "${warehouse.name}" hiện không hoạt động`,
                status: 400,
            };
        }

        // Xác định trạng thái mới dựa trên loại kho
        let newStatus = order.status;
        const actionType = 'warehouse_received';

        // Nếu là kho nguồn (source)
        if (warehouse.id === order.source_warehouse_id) {
            newStatus = 'source_warehouse_received';
        }
        // Nếu là kho đích (destination)
        else if (warehouse.id === order.destination_warehouse_id) {
            newStatus = 'destination_warehouse_received';
        }
        // Nếu là kho trung gian
        else {
            newStatus = 'in_transit';
        }

        // Cập nhật trạng thái current_warehouse_id trong tất cả tracking records
        await OrderWarehouseTracking.update(
            { is_current: false },
            {
                where: { order_id: orderId },
                transaction,
            }
        );

        // Tạo tracking record mới
        const tracking = await OrderWarehouseTracking.create(
            {
                order_id: orderId,
                warehouse_id: warehouseId,
                action: 'received',
                is_current: true,
                employee_id: employeeId,
                note,
                action_time: new Date(),
            },
            { transaction }
        );

        // Cập nhật đơn hàng (hook beforeUpdate sẽ tự tạo History khi status thay đổi)
        await order.update(
            {
                status: newStatus,
                current_warehouse_id: warehouseId,
            },
            { transaction, user: { id: employeeId } }
        );

        // Cập nhật current_load của kho
        await warehouse.increment('current_load', { by: 1, transaction });

        await transaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({
                    where: { id: orderId },
                    include: [
                        { model: Warehouse, as: 'sourceWarehouse' },
                        { model: Warehouse, as: 'destinationWarehouse' },
                        { model: Warehouse, as: 'currentWarehouse' },
                    ],
                }),
                tracking,
                message: `Đơn hàng đã được ghi nhận tại kho "${warehouse.name}"`,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Warehouse tracking service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Chuyển đơn hàng từ kho này sang kho khác
 * @param {string} orderId - ID đơn hàng
 * @param {number} fromWarehouseId - ID kho xuất
 * @param {number} toWarehouseId - ID kho đích
 * @param {number} employeeId - ID nhân viên thực hiện
 * @param {string} note - Ghi chú
 */
const transferOrderBetweenWarehousesService = async (
    orderId,
    fromWarehouseId,
    toWarehouseId,
    employeeId,
    note = null
) => {
    const transaction = await sequelize.transaction();

    try {
        const order = await Order.findOne({ where: { id: orderId } });
        if (!order) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Không tìm thấy đơn hàng',
                status: 404,
            };
        }

        if (order.current_warehouse_id !== fromWarehouseId) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Đơn hàng không ở kho xuất',
                status: 400,
            };
        }

        const fromWarehouse = await Warehouse.findOne({ where: { id: fromWarehouseId } });
        const toWarehouse = await Warehouse.findOne({ where: { id: toWarehouseId } });

        if (!fromWarehouse || !toWarehouse) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Không tìm thấy kho',
                status: 404,
            };
        }

        // Tạo tracking record cho xuất kho
        await OrderWarehouseTracking.create(
            {
                order_id: orderId,
                warehouse_id: fromWarehouseId,
                action: 'shipped',
                is_current: false,
                employee_id: employeeId,
                note: `Xuất sang kho "${toWarehouse.name}"`,
                action_time: new Date(),
            },
            { transaction }
        );

        // Lấy thông tin nhân viên
        const employee = await Employee.findByPk(employeeId);

        // Tạo history record cho xuất kho
        await History.create(
            {
                order_id: orderId,
                entity_type: 'order',
                previous_status: order.status,
                new_status: 'in_transit',
                status: 'in_transit',
                warehouse_id: fromWarehouseId,
                warehouse_name: fromWarehouse.name,
                employee_id: employeeId,
                employee_name: employee?.name || null,
                performed_by: 'employee',
                action_time: new Date(),
                note: `Xuất sang kho "${toWarehouse.name}"`,
                metadata: {
                    from_warehouse_id: fromWarehouseId,
                    from_warehouse_name: fromWarehouse.name,
                    to_warehouse_id: toWarehouseId,
                    to_warehouse_name: toWarehouse.name,
                },
            },
            { transaction }
        );

        // Giảm current_load của kho xuất
        await fromWarehouse.decrement('current_load', { by: 1, transaction });

        // Cập nhật trạng thái đơn hàng (không pass user để tránh duplicate history từ hook)
        await order.update(
            {
                status: 'in_transit',
                current_warehouse_id: null,
            },
            { transaction, hooks: false }
        );

        await transaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({
                    where: { id: orderId },
                    include: [
                        { model: Warehouse, as: 'sourceWarehouse' },
                        { model: Warehouse, as: 'destinationWarehouse' },
                        { model: Warehouse, as: 'currentWarehouse' },
                    ],
                }),
                message: `Đơn hàng đã được chuyển từ kho "${fromWarehouse.name}" sang kho "${toWarehouse.name}"`,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Warehouse tracking service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Lấy lịch sử tracking của đơn hàng qua các kho
 * @param {string} orderId - ID đơn hàng
 */
const getOrderWarehouseTrackingService = async (orderId) => {
    try {
        const order = await Order.findOne({ where: { id: orderId } });
        if (!order) {
            return {
                EC: 1,
                EM: 'Không tìm thấy đơn hàng',
                status: 404,
            };
        }

        const trackings = await OrderWarehouseTracking.findAll({
            where: { order_id: orderId },
            include: [
                {
                    model: Warehouse,
                    as: 'warehouse',
                    attributes: ['id', 'code', 'name', 'region', 'type', 'address'],
                },
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'name', 'email'],
                },
            ],
            order: [['action_time', 'ASC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                order,
                trackings,
            },
        };
    } catch (error) {
        logger.logError('Warehouse tracking service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Lấy danh sách đơn hàng hiện tại trong kho
 * @param {number} warehouseId - ID kho
 * @param {number} page - Trang
 * @param {number} pageSize - Số lượng mỗi trang
 */
const getOrdersInWarehouseService = async (warehouseId, page = 1, pageSize = 50) => {
    try {
        const warehouse = await Warehouse.findOne({ where: { id: warehouseId } });
        if (!warehouse) {
            return {
                EC: 1,
                EM: 'Không tìm thấy kho',
                status: 404,
            };
        }

        const { count, rows: orders } = await Order.findAndCountAll({
            where: { current_warehouse_id: warehouseId },
            include: [
                { model: Warehouse, as: 'sourceWarehouse', attributes: ['id', 'name', 'code'] },
                {
                    model: Warehouse,
                    as: 'destinationWarehouse',
                    attributes: ['id', 'name', 'code'],
                },
            ],
            order: [['update_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warehouse,
                orders,
                pagination: {
                    total: count,
                    page,
                    pageSize,
                    totalPages: Math.ceil(count / pageSize),
                },
            },
        };
    } catch (error) {
        logger.logError('Warehouse tracking service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    receiveOrderAtWarehouseService,
    transferOrderBetweenWarehousesService,
    getOrderWarehouseTrackingService,
    getOrdersInWarehouseService,
};
