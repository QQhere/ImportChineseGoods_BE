require('dotenv').config();

const sequelize = require('../config');
const Order = sequelize.models.Order;
const Customer = sequelize.models.Customer;
const Warehouse = sequelize.models.Warehouse;
const Parameter = sequelize.models.Parameter;
const OrderWarehouseTracking = sequelize.models.OrderWarehouseTracking;
const responseCodes = require('../utils/responseTypes');
const { Op, QueryTypes } = require('sequelize');
const logger = require('../config/logger');

/**
 * Lấy số ngày cảnh báo lưu kho từ parameters
 */
const getStorageWarningDays = async () => {
    try {
        const parameter = await Parameter.findOne({
            where: { type: 'storage_warning_days' },
        });
        return parameter ? parseInt(parameter.value, 10) : 15;
    } catch (error) {
        logger.logError('Get storage warning days error', error);
        return 15; // Default 15 days
    }
};

/**
 * Cập nhật số ngày lưu kho cho tất cả đơn hàng đang ở kho
 * Được gọi bởi cron job hàng ngày
 */
const updateStorageDaysService = async () => {
    try {
        // Gọi stored procedure
        const result = await sequelize.query('CALL sp_update_storage_days()', {
            type: QueryTypes.RAW,
        });

        logger.logInfo('Storage days updated', result);

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                message: 'Storage days updated successfully',
                result: result,
            },
        };
    } catch (error) {
        logger.logError('Update storage days error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Lấy danh sách đơn hàng có cảnh báo lưu kho (is_storage_warning = true)
 */
const getStorageWarningOrdersService = async (query) => {
    try {
        const page = parseInt(query.page) || 1;
        const pageSize = parseInt(query.pageSize) || 50;

        const conditions = {
            is_storage_warning: true,
            status: {
                [Op.notIn]: ['exported', 'cancelled'],
            },
        };

        // Filter theo warehouse
        if (query.warehouse_id) {
            conditions.current_warehouse_id = query.warehouse_id;
        }

        // Filter theo số ngày tối thiểu
        if (query.min_days) {
            conditions.storage_days = {
                [Op.gte]: parseInt(query.min_days, 10),
            };
        }

        const orders = await Order.findAndCountAll({
            where: conditions,
            include: [
                {
                    model: Customer,
                    as: 'customer',
                    attributes: ['id', 'name', 'phone', 'email'],
                },
                {
                    model: Warehouse,
                    as: 'currentWarehouse',
                    attributes: ['id', 'name', 'address', 'type'],
                },
            ],
            order: [['storage_days', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        // Lấy số ngày cảnh báo hiện tại
        const warningDays = await getStorageWarningDays();

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orders,
                warningThreshold: warningDays,
            },
        };
    } catch (error) {
        logger.logError('Get storage warning orders error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Lấy thống kê tổng quan về lưu kho
 */
const getStorageStatisticsService = async () => {
    try {
        const warningDays = await getStorageWarningDays();

        // Tổng số đơn đang cảnh báo
        const warningCount = await Order.count({
            where: {
                is_storage_warning: true,
                status: { [Op.notIn]: ['exported', 'cancelled'] },
            },
        });

        // Số đơn theo khoảng ngày lưu kho
        const storageBuckets = await Order.findAll({
            attributes: [
                [
                    sequelize.literal(`
                    CASE
                        WHEN storage_days <= 7 THEN '0-7 ngày'
                        WHEN storage_days <= 15 THEN '8-15 ngày'
                        WHEN storage_days <= 30 THEN '16-30 ngày'
                        ELSE '>30 ngày'
                    END
                `),
                    'bucket',
                ],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
            ],
            where: {
                status: { [Op.notIn]: ['exported', 'cancelled'] },
                current_warehouse_id: { [Op.ne]: null },
            },
            group: [
                sequelize.literal(`
                CASE
                    WHEN storage_days <= 7 THEN '0-7 ngày'
                    WHEN storage_days <= 15 THEN '8-15 ngày'
                    WHEN storage_days <= 30 THEN '16-30 ngày'
                    ELSE '>30 ngày'
                END
            `),
            ],
            raw: true,
        });

        // Thống kê theo kho
        const byWarehouse = await Order.findAll({
            attributes: [
                'current_warehouse_id',
                [sequelize.fn('COUNT', sequelize.col('Order.id')), 'total'],
                [
                    sequelize.fn(
                        'SUM',
                        sequelize.literal('CASE WHEN is_storage_warning = 1 THEN 1 ELSE 0 END')
                    ),
                    'warning_count',
                ],
                [sequelize.fn('AVG', sequelize.col('storage_days')), 'avg_days'],
                [sequelize.fn('MAX', sequelize.col('storage_days')), 'max_days'],
            ],
            include: [
                {
                    model: Warehouse,
                    as: 'currentWarehouse',
                    attributes: ['id', 'name'],
                },
            ],
            where: {
                status: { [Op.notIn]: ['exported', 'cancelled'] },
                current_warehouse_id: { [Op.ne]: null },
            },
            group: ['current_warehouse_id'],
            raw: true,
            nest: true,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warningThreshold: warningDays,
                totalWarning: warningCount,
                storageBuckets,
                byWarehouse,
            },
        };
    } catch (error) {
        logger.logError('Get storage statistics error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Cập nhật thủ công storage_days cho một đơn hàng cụ thể
 */
const updateOrderStorageDaysService = async (orderId) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({
            where: { id: orderId },
            transaction: dbTransaction,
        });

        if (!order) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        // Tìm tracking record gần nhất với action = 'received'
        const tracking = await OrderWarehouseTracking.findOne({
            where: {
                order_id: orderId,
                action: 'received',
                is_current: true,
            },
            order: [['action_time', 'DESC']],
            transaction: dbTransaction,
        });

        if (!tracking) {
            await dbTransaction.rollback();
            return {
                ...responseCodes.UPDATE_SUCCESS,
                DT: {
                    message: 'No warehouse tracking found, storage_days unchanged',
                    order,
                },
            };
        }

        // Tính số ngày
        const actionDate = new Date(tracking.action_time);
        const today = new Date();
        const diffTime = Math.abs(today - actionDate);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        // Lấy số ngày cảnh báo
        const warningDays = await getStorageWarningDays();

        // Cập nhật order
        await order.update(
            {
                storage_days: diffDays,
                is_storage_warning: diffDays > warningDays,
            },
            { transaction: dbTransaction }
        );

        await dbTransaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order,
                storage_days: diffDays,
                is_storage_warning: diffDays > warningDays,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Update order storage days error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    getStorageWarningDays,
    updateStorageDaysService,
    getStorageWarningOrdersService,
    getStorageStatisticsService,
    updateOrderStorageDaysService,
};
