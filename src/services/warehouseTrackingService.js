require('dotenv').config();

const sequelize = require('../config');
const Order = sequelize.models.Order;
const Warehouse = sequelize.models.Warehouse;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');

const receiveOrderAtWarehouseService = async (orderId, warehouseId, employeeId, note = null) => {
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

        // Xác định trạng thái mới dựa trên kho
        let newStatus = order.status;
        if (warehouse.id === order.source_warehouse_id) {
            newStatus = 'cn_warehouse';
        } else if (warehouse.id === order.destination_warehouse_id) {
            newStatus = 'vn_warehouse';
        }

        // Cập nhật order - hook beforeUpdate sẽ tự tạo history
        await order.update(
            {
                status: newStatus,
                current_warehouse_id: warehouseId,
            },
            { transaction, user: { id: employeeId } }
        );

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
                message: `Đơn hàng đã được ghi nhận tại kho "${warehouse.name}"`,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Warehouse tracking service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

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

        // Cập nhật order - hook beforeUpdate sẽ tự tạo history
        await order.update(
            {
                status: 'vn_shipping',
                current_warehouse_id: null,
            },
            { transaction, user: { id: employeeId } }
        );

        await fromWarehouse.decrement('current_load', { by: 1, transaction });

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
                { model: Warehouse, as: 'destinationWarehouse', attributes: ['id', 'name', 'code'] },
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
    getOrdersInWarehouseService,
};
