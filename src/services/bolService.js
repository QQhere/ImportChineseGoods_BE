require('dotenv').config();

const { Op, literal } = require('sequelize');
const sequelize = require('../config');
const AnonymousConsignment = sequelize.models.AnonymousConsignment;
const BOL = sequelize.models.BOL;
const Consignment = sequelize.models.Consignment;
const Order = sequelize.models.Order;
const Customer = sequelize.models.Customer;
const History = sequelize.models.History;
const Warehouse = sequelize.models.Warehouse;
const OrderReturn = sequelize.models.OrderReturn;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');
const { WAREHOUSE_REGION, BOL_STATUS } = require('../constants/enums');

/**
 * Xác định trạng thái BOL dựa vào loại đơn và kho hiện tại
 * @param {string} entityType - Loại đơn: 'order', 'consignment', 'anonymous', 'return'
 * @param {number} currentWarehouseId - ID kho hiện tại
 * @param {string} warehouseRegion - Region của kho: 'china' hoặc 'vietnam'
 * @param {number|null} sourceWarehouseId - ID kho nguồn (order có, consignment không có)
 * @param {number|null} destinationWarehouseId - ID kho đích
 * @returns {string} Trạng thái BOL
 */
const determineStatus = (
    entityType,
    currentWarehouseId,
    warehouseRegion,
    sourceWarehouseId,
    destinationWarehouseId
) => {
    switch (entityType) {
        case 'order':
            // Order có cả source_id và destination_id
            if (currentWarehouseId === sourceWarehouseId) {
                return BOL_STATUS.SOURCE_WAREHOUSE_RECEIVED;
            } else if (currentWarehouseId === destinationWarehouseId) {
                return BOL_STATUS.DESTINATION_WAREHOUSE_RECEIVED;
            } else {
                return BOL_STATUS.IN_TRANSIT;
            }

        case 'consignment':
            // Consignment chỉ có destination_id, cần kiểm tra theo region
            if (warehouseRegion === WAREHOUSE_REGION.CHINA) {
                return BOL_STATUS.SOURCE_WAREHOUSE_RECEIVED;
            } else if (currentWarehouseId === destinationWarehouseId) {
                return BOL_STATUS.DESTINATION_WAREHOUSE_RECEIVED;
            } else {
                return BOL_STATUS.IN_TRANSIT;
            }

        case 'anonymous':
            // Anonymous không có source_id và destination_id, kiểm tra theo region
            if (warehouseRegion === WAREHOUSE_REGION.CHINA) {
                return BOL_STATUS.SOURCE_WAREHOUSE_RECEIVED;
            } else {
                return BOL_STATUS.DESTINATION_WAREHOUSE_RECEIVED;
            }

        case 'return':
            // Order return chỉ có destination_id
            if (currentWarehouseId === destinationWarehouseId) {
                return BOL_STATUS.DESTINATION_WAREHOUSE_RECEIVED;
            } else {
                return BOL_STATUS.IN_TRANSIT;
            }

        default:
            return BOL_STATUS.IN_TRANSIT;
    }
};

const createBOLService = async (data, dbTransation) => {
    const transaction = dbTransation || (await sequelize.transaction());
    if (!data.bol_code || !data.status) {
        return responseCodes.INVALID;
    }
    try {
        // Tạo anonymous consignment (chưa gán khách hàng)
        // AnonymousConsignment không có warehouse fields, chỉ lưu status và weight
        const anonymousData = {
            status: data.status,
            weight: data.weight,
        };

        const anonymous = await AnonymousConsignment.create(anonymousData, { transaction });

        // Tạo BOL với đúng status từ data (source_warehouse_received hoặc destination_warehouse_received)
        // Lưu warehouse info trực tiếp vào BOL để có thể filter
        const bolData = {
            bol_code: data.bol_code,
            anonymous_id: anonymous.id,
            status: data.status, // QUAN TRỌNG: set status cho BOL = status được gửi lên
            weight: data.weight,
            current_warehouse_id: data.current_warehouse_id || null,
        };

        const result = await BOL.create(bolData, { transaction });

        if (!dbTransation) {
            await transaction.commit();
        }
        return {
            ...responseCodes.CREATE_BOL_SUCCESS,
            DT: {
                bol: result,
            },
        };
    } catch (error) {
        if (!dbTransation) {
            await transaction.rollback();
        }
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateBOLService = async (user, bol_code, data) => {
    const transaction = await sequelize.transaction();
    try {
        const bol = await BOL.findOne({ where: { bol_code }, transaction });

        // Lấy thông tin kho hiện tại (region và type)
        const warehouse = await Warehouse.findOne({
            where: { id: data.current_warehouse_id },
            attributes: ['id', 'type', 'region'],
            transaction,
        });

        if (!warehouse) {
            await transaction.rollback();
            return responseCodes.INVALID;
        }

        const warehouseRegion = warehouse.region;
        const currentWarehouseId = data.current_warehouse_id;

        // Nếu BOL chưa tồn tại -> tạo mới (đơn vô danh)
        if (!bol) {
            // Đơn vô danh: xác định status theo region
            const newStatus = determineStatus(
                'anonymous',
                currentWarehouseId,
                warehouseRegion,
                null,
                null
            );

            data.bol_code = bol_code;
            data.status = newStatus;
            const result = await createBOLService(data, transaction);

            if (result.EC === 0) {
                await transaction.commit();
            } else {
                await transaction.rollback();
            }
            return result;
        }

        // BOL đã tồn tại -> xác định loại đơn và cập nhật trạng thái
        let newStatus;
        let entityToUpdate = null;
        let entityType = null;

        if (bol.order_id) {
            // Đơn đặt hàng hộ
            entityType = 'order';
            const order = await Order.findOne({ where: { id: bol.order_id }, transaction });
            newStatus = determineStatus(
                'order',
                currentWarehouseId,
                warehouseRegion,
                order.source_warehouse_id,
                order.destination_warehouse_id
            );
            entityToUpdate = order;
        } else if (bol.consignment_id) {
            // Đơn ký gửi
            entityType = 'consignment';
            const consignment = await Consignment.findOne({
                where: { id: bol.consignment_id },
                transaction,
            });
            newStatus = determineStatus(
                'consignment',
                currentWarehouseId,
                warehouseRegion,
                null,
                consignment.destination_warehouse_id
            );
            entityToUpdate = consignment;
        } else if (bol.anonymous_id) {
            // Đơn vô danh
            entityType = 'anonymous';
            const anonymous = await AnonymousConsignment.findOne({
                where: { id: bol.anonymous_id },
                transaction,
            });
            newStatus = determineStatus(
                'anonymous',
                currentWarehouseId,
                warehouseRegion,
                null,
                null
            );
            entityToUpdate = anonymous;
        } else if (bol.return_id) {
            // Đơn trả hàng
            entityType = 'return';
            const returnOrder = await OrderReturn.findOne({
                where: { id: bol.return_id },
                transaction,
            });
            newStatus = determineStatus(
                'return',
                currentWarehouseId,
                warehouseRegion,
                null,
                returnOrder.destination_warehouse_id
            );
            entityToUpdate = returnOrder;
        }

        // Nếu trạng thái giữ nguyên (quét lại cùng kho) -> trả về đã import
        if (bol.status === newStatus) {
            await transaction.rollback();
            return responseCodes.BOL_IMPORTED;
        }

        // Cập nhật BOL
        await bol.update(
            {
                status: newStatus,
                weight: data?.weight,
                current_warehouse_id: currentWarehouseId,
            },
            { transaction }
        );

        // Cập nhật entity tương ứng
        if (entityToUpdate) {
            const updateData = {
                status: newStatus,
                weight: data?.weight,
            };

            // Chỉ cập nhật current_warehouse_id nếu entity không phải anonymous
            if (entityType !== 'anonymous') {
                updateData.current_warehouse_id = currentWarehouseId;
            }

            await entityToUpdate.update(updateData, { transaction, user });
        }

        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                bol,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const assignCustomerService = async (user, customerId, data) => {
    const transaction = await sequelize.transaction();
    try {
        const customer = await Customer.findOne({ where: { id: customerId }, transaction });

        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        const lastConsignment = await Consignment.findOne(
            {
                order: [['id', 'DESC']],
                attributes: ['id'],
                limit: 1,
            },
            { transaction }
        );

        let newConsignmentId = 'KG0001';

        if (lastConsignment) {
            const lastNumber = parseInt(lastConsignment.id.replace('KG', ''), 10);
            newConsignmentId = `KG${String(lastNumber + 1).padStart(4, '0')}`;
        }

        for (const bol of data.bols) {
            const lastNumber = parseInt(newConsignmentId.replace('KG', ''), 10);
            newConsignmentId = `KG${String(lastNumber + 1).padStart(4, '0')}`;

            // Xác định warehouse cho consignment
            // Ưu tiên: 1. current_warehouse_id từ BOL, 2. default_warehouse_id của customer, 3. fallback warehouse_id = 1
            const currentWarehouseId = bol?.current_warehouse_id || null;
            const destinationWarehouseId = customer.default_warehouse_id || 1;

            const consignment = await Consignment.create(
                {
                    id: newConsignmentId,
                    customer_id: customerId,
                    destination_warehouse_id: destinationWarehouseId,
                    current_warehouse_id: currentWarehouseId,
                    status: bol?.status,
                    weight: bol?.weight || 0,
                    note: `Gán khách hàng ${customer.name} cho vận đơn ${bol.bol_code}`,
                },
                { transaction, user }
            );

            await BOL.update(
                { consignment_id: consignment.id },
                { where: { bol_code: bol.bol_code }, transaction }
            );

            if (bol.anonymous_id) {
                const histories = await History.findAll({
                    where: { anonymous_id: bol.anonymous.id },
                    transaction,
                });
                for (const history of histories) {
                    await history.update(
                        {
                            consignment_id: consignment.id,
                            anonymous_id: null,
                        },
                        { transaction }
                    );
                }
                const anonymous = await AnonymousConsignment.findOne({
                    where: { id: bol.anonymous_id },
                    transaction,
                });
                if (anonymous) {
                    await anonymous.destroy({ transaction });
                }
            }
        }
        await transaction.commit();
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        await transaction.rollback();
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getBOLsByStatusService = async (status, page, pageSize) => {
    try {
        const bols = await BOL.findAndCountAll({
            where: { status: status },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
                { model: AnonymousConsignment, as: 'anonymous' },
            ],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        if (bols.length === 0) {
            return responseCodes.DATA_NOT_FOUND;
        }

        const formattedBOLs = bols.map((bol) => {
            let order = null;

            if (bol.order) {
                order = {
                    type: 'order',
                    data: bol.order,
                };
            } else if (bol.consignment) {
                order = {
                    type: 'consignment',
                    data: bol.consignment,
                };
            } else if (bol.anonymous) {
                order = {
                    type: 'anonymous',
                    data: bol.anonymous,
                };
            }

            return {
                bol_code: bol.bol_code,
                status: bol.status,
                order: order,
            };
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                bols: formattedBOLs,
            },
        };
    } catch (error) {
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const searchBOLService = async (query, page, pageSize) => {
    try {
        const offset = (page - 1) * pageSize;
        const limit = pageSize;

        const include = [
            {
                model: Order,
                as: 'order',
                attributes: ['id', 'customer_id'],
                include: [{ model: History, as: 'histories' }],
            },
            {
                model: Consignment,
                as: 'consignment',
                attributes: ['id', 'customer_id'],
                include: [{ model: History, as: 'histories' }],
            },
            {
                model: AnonymousConsignment,
                as: 'anonymous',
                attributes: ['id'],
                include: [{ model: History, as: 'histories' }],
            },
        ];

        let bols = {};

        if (query?.customer && query.customer !== 'anonymous') {
            const conditions = [];
            const fromDate = new Date(query.dateRange[0]).toISOString();
            const toDate = new Date(query.dateRange[1]).toISOString();

            conditions.push(`b.update_at BETWEEN '${fromDate}' AND '${toDate}'`);
            conditions.push(
                `(c.customer_id = '${query.customer}' OR o.customer_id = '${query.customer}')`
            );

            if (query?.status) {
                conditions.push(`b.status = '${query.status}'`);
            }

            if (query?.search) {
                conditions.push(
                    `(b.bol_code LIKE '%${query.search}%' OR o.order_id LIKE '%${query.search}%' OR c.consignment_id LIKE '%${query.search}%' OR b.anonymous_id LIKE '%${query.search}%')`
                );
            }

            // Filter theo warehouse - từ BOL hoặc Order/Consignment
            if (query?.source_warehouse_id) {
                conditions.push(
                    `(o.source_warehouse_id = ${query.source_warehouse_id} OR c.source_warehouse_id = ${query.source_warehouse_id})`
                );
            }
            if (query?.current_warehouse_id) {
                // Filter theo current_warehouse_id của BOL - vị trí hiện tại của vận đơn
                conditions.push(`b.current_warehouse_id = ${query.current_warehouse_id}`);
            }

            const sql = `
                SELECT b.bol_code, b.update_at
                FROM bols b
                LEFT JOIN orders o ON b.order_id = o.id
                LEFT JOIN consignments c ON b.consignment_id = c.id
                WHERE ${conditions.join(' AND ')}
                GROUP BY b.bol_code
                ORDER BY b.update_at DESC
                LIMIT ${limit} OFFSET ${offset};
            `;
            const [bolList] = await sequelize.query(sql);
            const ans = [];
            for (const bol of bolList) {
                const result = await BOL.findOne({
                    where: { bol_code: bol.bol_code },
                    include,
                    order: [['update_at', 'DESC']],
                });
                ans.push(result);
            }

            bols = {
                count: ans.length,
                rows: ans,
            };
        } else {
            // Nếu có filter theo warehouse, cần dùng raw query
            if (query?.source_warehouse_id || query?.current_warehouse_id) {
                const conditions = [];
                const fromDate = new Date(query.dateRange[0]).toISOString();
                const toDate = new Date(query.dateRange[1]).toISOString();

                conditions.push(`b.update_at BETWEEN '${fromDate}' AND '${toDate}'`);

                if (query?.status) {
                    conditions.push(`b.status = '${query.status}'`);
                }

                if (query?.search) {
                    conditions.push(
                        `(b.bol_code LIKE '%${query.search}%' OR b.order_id LIKE '%${query.search}%' OR b.consignment_id LIKE '%${query.search}%' OR b.anonymous_id LIKE '%${query.search}%')`
                    );
                }

                // Filter chỉ BOL vô danh nếu customer = 'anonymous'
                if (query?.customer === 'anonymous') {
                    conditions.push('b.anonymous_id IS NOT NULL');
                }

                // Filter theo warehouse - từ BOL hoặc Order/Consignment
                if (query?.source_warehouse_id) {
                    conditions.push(
                        `(o.source_warehouse_id = ${query.source_warehouse_id} OR c.source_warehouse_id = ${query.source_warehouse_id})`
                    );
                }
                if (query?.current_warehouse_id) {
                    // Filter theo current_warehouse_id của BOL - vị trí hiện tại của vận đơn
                    conditions.push(`b.current_warehouse_id = ${query.current_warehouse_id}`);
                }

                // Count query
                const countSql = `
                    SELECT COUNT(DISTINCT b.bol_code) as total
                    FROM bols b
                    LEFT JOIN orders o ON b.order_id = o.id
                    LEFT JOIN consignments c ON b.consignment_id = c.id
                    WHERE ${conditions.join(' AND ')}
                `;
                const [[countResult]] = await sequelize.query(countSql);

                // Data query
                const sql = `
                    SELECT b.bol_code, b.update_at
                    FROM bols b
                    LEFT JOIN orders o ON b.order_id = o.id
                    LEFT JOIN consignments c ON b.consignment_id = c.id
                    WHERE ${conditions.join(' AND ')}
                    GROUP BY b.bol_code
                    ORDER BY b.update_at DESC
                    LIMIT ${limit} OFFSET ${offset};
                `;
                const [bolList] = await sequelize.query(sql);

                const ans = [];
                for (const bol of bolList) {
                    const result = await BOL.findOne({
                        where: { bol_code: bol.bol_code },
                        include,
                        order: [['update_at', 'DESC']],
                    });
                    ans.push(result);
                }

                bols = {
                    count: countResult?.total || 0,
                    rows: ans,
                };
            } else {
                // Không có filter warehouse - dùng ORM bình thường
                const conditions = {
                    update_at: {
                        [Op.between]: [new Date(query.dateRange[0]), new Date(query.dateRange[1])],
                    },
                    ...(query?.status && { status: query.status }),
                    ...(query?.search && {
                        [Op.or]: [
                            { consignment_id: { [Op.like]: `%${query.search}%` } },
                            { id: { [Op.like]: `%${query.search}%` } },
                            { anonymous_id: { [Op.like]: `%${query.search}%` } },
                            { order_id: { [Op.like]: `%${query.search}%` } },
                        ],
                    }),
                    ...(query?.customer && { anonymous_id: { [Op.not]: null } }),
                };

                bols = await BOL.findAndCountAll({
                    where: conditions,
                    include,
                    distinct: true,
                    order: [['update_at', 'DESC']],
                    offset,
                    limit,
                });
            }
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                bols,
            },
        };
    } catch (error) {
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteBOLService = async (id, transaction) => {
    try {
        const bol = await BOL.findOne({
            where: { bol_code: id },
            include: [
                {
                    model: AnonymousConsignment,
                    as: 'anonymous',
                    attribute: ['id'],
                    include: [
                        {
                            model: History,
                            as: 'histories',
                            attributes: ['id'],
                        },
                    ],
                },
            ],
            transaction,
        });
        if (!bol) {
            await transaction.rollback();
            return responseCodes.BOL_NOT_FOUND;
        }

        const anonymous = await AnonymousConsignment.findOne({
            where: { id: bol.anonymous_id },
            transaction,
        });

        if (bol.anonymous_id && bol.anonymous.histories.length < 2) {
            await bol.destroy();
            await anonymous.destroy();
            await transaction.commit();
            return responseCodes.DELETE_BOL_SUCCESS;
        }

        await transaction.rollback();
        return responseCodes.UNPROFITABLE;
    } catch (error) {
        await transaction.rollback();
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const undoBOLService = async (user, bol_code) => {
    const transaction = await sequelize.transaction();
    try {
        const bol = await BOL.findOne({
            where: { bol_code },
            include: [
                {
                    model: Order,
                    as: 'order',
                    attributes: ['id'],
                    include: [
                        {
                            model: History,
                            as: 'histories',
                        },
                    ],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id'],
                    include: [
                        {
                            model: History,
                            as: 'histories',
                        },
                    ],
                },
                {
                    model: AnonymousConsignment,
                    as: 'anonymous',
                    attributes: ['id'],
                    include: [
                        {
                            model: History,
                            as: 'histories',
                        },
                    ],
                },
            ],
            transaction,
        });

        if (!bol) {
            return responseCodes.BOL_NOT_FOUND;
        }

        let previousStatus = null;

        if (bol.order && bol.order.histories.length > 1) {
            const sortedHistories = [...bol.order.histories].reverse();
            previousStatus = sortedHistories[1]?.status;
        } else if (bol.consignment && bol.consignment.histories.length > 1) {
            const sortedHistories = [...bol.consignment.histories].reverse();
            previousStatus = sortedHistories[1]?.status;
        } else if (bol.anonymous && bol.anonymous.histories.length > 1) {
            const sortedHistories = [...bol.anonymous.histories].reverse();
            previousStatus = sortedHistories[1]?.status;
        }

        if (previousStatus) {
            await bol.update({ status: previousStatus }, { transaction });

            if (bol.order_id) {
                const order = await Order.findOne({ where: { id: bol.order_id }, transaction });
                await order.update({ status: previousStatus }, { user, transaction });
            } else if (bol.consignment_id) {
                const consignment = await Consignment.findOne({
                    where: { id: bol.consignment_id },
                    transaction,
                });
                await consignment.update({ status: previousStatus }, { user, transaction });
            } else if (bol.anonymous_id) {
                const anonymous = await AnonymousConsignment.findOne({
                    where: { id: bol.anonymous_id },
                    transaction,
                });
                await anonymous.update({ status: previousStatus }, { user, transaction });
            }
        } else {
            return await deleteBOLService(bol_code, transaction);
        }

        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                bol,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('BOL service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createBOLService,
    getBOLsByStatusService,
    searchBOLService,
    updateBOLService,
    assignCustomerService,
    deleteBOLService,
    undoBOLService,
};
