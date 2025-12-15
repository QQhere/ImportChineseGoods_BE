require('dotenv').config();

const sequelize = require('../config');
const Warehouse = sequelize.models.Warehouse;
const Order = sequelize.models.Order;
const Consignment = sequelize.models.Consignment;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');
const { Op } = require('sequelize');

const createWarehouseService = async (data) => {
    try {
        // Check if code already exists
        const existingWarehouse = await Warehouse.findOne({ where: { code: data.code } });
        if (existingWarehouse) {
            return {
                EC: 1,
                EM: `Mã kho "${data.code}" đã tồn tại`,
                status: 400,
            };
        }

        const result = await Warehouse.create(data);

        return {
            ...responseCodes.CREATE_WAREHOUSE_SUCCESS,
            DT: {
                warehouse: result,
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllWarehouseService = async (page, pageSize, filters = {}) => {
    try {
        const whereClause = {};

        // Filter by is_active
        if (filters.is_active !== undefined) {
            whereClause.is_active = filters.is_active === 'true' || filters.is_active === true;
        }

        // Filter by region
        if (filters.region && ['china', 'vietnam'].includes(filters.region)) {
            whereClause.region = filters.region;
        }

        // Filter by type
        if (filters.type && ['source', 'destination'].includes(filters.type)) {
            whereClause.type = filters.type;
        }

        const { count, rows: warehouses } = await Warehouse.findAndCountAll({
            where: whereClause,
            order: [['update_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warehouses,
                pagination: {
                    total: count,
                    page,
                    pageSize,
                    totalPages: Math.ceil(count / pageSize),
                },
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getWarehouseByIdService = async (id) => {
    try {
        const warehouse = await Warehouse.findOne({
            where: { id },
            include: [
                {
                    model: Order,
                    as: 'currentOrders',
                    attributes: ['id', 'status'],
                    limit: 10,
                },
            ],
        });

        if (!warehouse) {
            return responseCodes.NOT_FOUND;
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warehouse,
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getWarehousesByRegionService = async (region) => {
    try {
        const warehouses = await Warehouse.findAll({
            where: {
                region,
                is_active: true,
            },
            order: [['name', 'ASC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warehouses,
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getWarehousesByTypeService = async (type) => {
    try {
        const warehouses = await Warehouse.findAll({
            where: {
                type,
                is_active: true,
            },
            order: [
                ['region', 'ASC'],
                ['name', 'ASC'],
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                warehouses,
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateWarehouseService = async (id, data) => {
    try {
        const warehouse = await Warehouse.findOne({ where: { id } });
        if (!warehouse) {
            return responseCodes.NOT_FOUND;
        }

        // Check if code is being changed and already exists
        if (data.code && data.code !== warehouse.code) {
            const existingWarehouse = await Warehouse.findOne({ where: { code: data.code } });
            if (existingWarehouse) {
                return {
                    EC: 1,
                    EM: `Mã kho "${data.code}" đã tồn tại`,
                    status: 400,
                };
            }
        }

        await warehouse.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                warehouse,
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteWarehouseService = async (id) => {
    try {
        const warehouse = await Warehouse.findOne({ where: { id } });
        if (!warehouse) {
            return responseCodes.NOT_FOUND;
        }

        // Check if warehouse has orders or consignments
        const orderCount = await Order.count({
            where: {
                [Op.or]: [
                    { source_warehouse_id: id },
                    { destination_warehouse_id: id },
                    { current_warehouse_id: id },
                ],
            },
        });

        const consignmentCount = await Consignment.count({
            where: {
                [Op.or]: [
                    { source_warehouse_id: id },
                    { destination_warehouse_id: id },
                    { current_warehouse_id: id },
                ],
            },
        });

        if (orderCount > 0 || consignmentCount > 0) {
            return {
                EC: 1,
                EM: `Không thể xóa kho này vì có ${orderCount} đơn hàng và ${consignmentCount} lô hàng đang liên kết`,
                status: 400,
            };
        }

        await warehouse.destroy();
        return responseCodes.DELETE_SUCCESS;
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const toggleWarehouseStatusService = async (id) => {
    try {
        const warehouse = await Warehouse.findOne({ where: { id } });
        if (!warehouse) {
            return responseCodes.NOT_FOUND;
        }

        await warehouse.update({ is_active: !warehouse.is_active });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                warehouse,
                message: warehouse.is_active ? 'Kho đã được kích hoạt' : 'Kho đã được vô hiệu hóa',
            },
        };
    } catch (error) {
        logger.logError('Warehouse service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createWarehouseService,
    getAllWarehouseService,
    getWarehouseByIdService,
    getWarehousesByRegionService,
    getWarehousesByTypeService,
    updateWarehouseService,
    deleteWarehouseService,
    toggleWarehouseStatusService,
};
