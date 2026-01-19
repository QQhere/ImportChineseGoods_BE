require('dotenv').config();

const sequelize = require('../config');
const Order = sequelize.models.Order;
const Consignment = sequelize.models.Consignment;
const Customer = sequelize.models.Customer;
const Employee = sequelize.models.Employee;
const Transaction = sequelize.models.Transaction;

const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');

const { Op, literal } = require('sequelize');

const normalQuery = async (query) => {
    const conditions = {};
    if (query?.dateRange) {
        conditions.create_at = { [Op.between]: query.dateRange };
    }

    // Filter theo khách hàng cụ thể
    if (query?.customer && query.customer !== 'all') {
        conditions.customer_id = query.customer;
    }
    // Filter theo nhân viên phụ trách (employee_id của khách hàng)
    else if (query?.employee && query.employee !== 'all') {
        const customerIds = await Customer.findAll({
            attributes: ['id'],
            where: { employee_id: query.employee },
        });

        const customerIdList = customerIds.map((c) => c.id);

        if (customerIdList.length) {
            conditions.customer_id = { [Op.in]: customerIdList };
        } else {
            conditions.customer_id = null;
        }
    }

    if (query?.status && query.status !== 'all') {
        conditions.status = query.status;
    }

    return conditions;
};

const getOrderService = async (query, page, pageSize) => {
    try {
        const conditions = await normalQuery(query);
        let orders, consignments;
        const offset = (page - 1) * pageSize;
        const limit = pageSize;

        if (query.type === 'order') {
            orders = await Order.findAndCountAll({
                where: conditions,
                order: [['create_at', 'DESC']],
                limit: pageSize,
                offset: (page - 1) * pageSize,
                include: [
                    {
                        model: Customer,
                        as: 'customer',
                        attributes: ['name', 'id'],
                    },
                ],
            });

            return {
                ...responseCodes.GET_DATA_SUCCESS,
                DT: {
                    data: orders.rows,
                    count: orders.count,
                },
            };
        }

        if (query.type === 'consignment') {
            consignments = await Consignment.findAndCountAll({
                where: conditions,
                order: [['create_at', 'DESC']],
                limit: pageSize,
                offset: (page - 1) * pageSize,
                include: [
                    {
                        model: Customer,
                        as: 'customer',
                        attributes: ['name', 'id'],
                    },
                ],
            });

            return {
                ...responseCodes.GET_DATA_SUCCESS,
                DT: {
                    data: consignments.rows,
                    count: consignments.count,
                },
            };
        }

        const whereClauseOrder = [];
        const whereClauseConsignment = [];
        const replacements = {};

        if (query.dateRange && Array.isArray(query.dateRange) && query.dateRange.length === 2) {
            whereClauseOrder.push('o.create_at BETWEEN :fromDate AND :toDate');
            whereClauseConsignment.push('csg.create_at BETWEEN :fromDate AND :toDate');
            replacements.fromDate = query.dateRange[0];
            replacements.toDate = query.dateRange[1];
        }

        // Filter theo khách hàng cụ thể
        if (query.customer && query.customer !== 'all') {
            whereClauseOrder.push('o.customer_id = :customerId');
            whereClauseConsignment.push('csg.customer_id = :customerId');
            replacements.customerId = query.customer;
        }
        // Filter theo nhân viên phụ trách
        else if (query.employee && query.employee !== 'all') {
            if (conditions.customer_id && conditions.customer_id[Op.in]) {
                whereClauseOrder.push('o.customer_id IN (:customerIds)');
                whereClauseConsignment.push('csg.customer_id IN (:customerIds)');
                replacements.customerIds = conditions.customer_id[Op.in];
            } else if (conditions.customer_id === null) {
                whereClauseOrder.push('o.customer_id IS NULL');
                whereClauseConsignment.push('csg.customer_id IS NULL');
            }
        }

        if (conditions.status) {
            whereClauseOrder.push('o.status = :status');
            whereClauseConsignment.push('csg.status = :status');
            replacements.status = conditions.status;
        }

        const whereClauseOrderStr = whereClauseOrder.length
            ? whereClauseOrder.join(' AND ')
            : '1=1';
        const whereClauseConsignmentStr = whereClauseConsignment.length
            ? whereClauseConsignment.join(' AND ')
            : '1=1';

        const countResults = await sequelize.query(
            `
            SELECT COUNT(*) as total FROM (
                SELECT o.id
                FROM orders o
                INNER JOIN customers c ON o.customer_id = c.id
                WHERE ${whereClauseOrderStr}

                UNION ALL

                SELECT csg.id
                FROM consignments csg
                INNER JOIN customers c ON csg.customer_id = c.id
                WHERE ${whereClauseConsignmentStr}
            ) AS combined
            `,
            {
                replacements,
                type: sequelize.QueryTypes.SELECT,
            }
        );

        const totalCount = countResults[0]?.total || 0;

        const mergedResults = await sequelize.query(
            `
            SELECT combined.*, customers.name
            FROM (
                SELECT o.id, o.update_at, o.customer_id, o.applicable_rate, o.original_rate, o.status, o.commodity_money, o.total_amount, o.create_at, o.shipping_fee, o.weight, o.original_weight_fee, o.actual_payment_amount
                FROM orders o
                INNER JOIN customers c ON o.customer_id = c.id
                WHERE ${whereClauseOrderStr}

                UNION ALL

                SELECT csg.id, csg.update_at, csg.customer_id, NULL AS applicable_rate, NULL AS original_rate, csg.status, NULL AS commodity_money, csg.total_amount, csg.create_at, csg.shipping_fee, csg.weight, csg.original_weight_fee, NULL AS actual_payment_amount
                FROM consignments csg
                INNER JOIN customers c ON csg.customer_id = c.id
                WHERE ${whereClauseConsignmentStr}
            ) AS combined
            INNER JOIN customers ON combined.customer_id = customers.id
            ORDER BY combined.create_at DESC
            LIMIT ${limit} OFFSET ${offset};
            `,
            {
                replacements: {
                    ...replacements,
                    pageSize,
                    offset: (page - 1) * pageSize,
                },
                type: sequelize.QueryTypes.SELECT,
            }
        );

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                data: mergedResults,
                count: totalCount,
            },
        };
    } catch (error) {
        logger.logError('Statistics service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const revenueStatisticsService = async (query, page, pageSize) => {
    try {
        const conditions = await normalQuery(query);
        const revenue = {};

        if (query.type !== 'consignment') {
            revenue.totalOrder = await Order.count({
                where: conditions,
            });

            revenue.totalRevenueOrder =
                (await Order.sum('total_amount', {
                    where: conditions,
                })) || 0;

            revenue.totalCommodityMoneyTQ =
                (await Order.sum('commodity_money', {
                    where: conditions,
                })) || 0;

            const orders = await Order.findAll({
                attributes: [
                    'commodity_money',
                    'applicable_rate',
                    'shipping_fee',
                    'shipping_discount',
                ],
                where: conditions,
            });

            revenue.totalCommodityMoneyVN = orders.reduce((sum, order) => {
                return sum + order.commodity_money * order.applicable_rate;
            }, 0);

            revenue.totalShippingFee = orders.reduce((sum, order) => {
                return sum + order.shipping_fee * (1 - order.shipping_discount / 100);
            }, 0);
        }

        if (query.type !== 'order') {
            revenue.totalConsignment = await Consignment.count({
                where: conditions,
            });

            revenue.totalRevenueConsignment =
                (await Consignment.sum('total_amount', {
                    where: conditions,
                })) || 0;

            const consignments = await Consignment.findAll({
                attributes: ['shipping_fee', 'shipping_discount'],
                where: conditions,
            });

            revenue.totalConsignmentShippingFee = consignments.reduce((sum, consignment) => {
                return sum + consignment.shipping_fee * (1 - consignment.shipping_discount / 100);
            }, 0);
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                statistics: {
                    count: (revenue?.totalOrder || 0) + (revenue?.totalConsignment || 0),
                    totalRevenue:
                        (revenue?.totalRevenueOrder || 0) + (revenue?.totalRevenueConsignment || 0),
                    totalCommodityMoneyTQ: revenue?.totalCommodityMoneyTQ || 0,
                    totalCommodityMoneyVN: revenue?.totalCommodityMoneyVN || 0,
                    totalShippingFee:
                        (revenue?.totalShippingFee || 0) +
                        (revenue?.totalConsignmentShippingFee || 0),
                },
            },
        };
    } catch (error) {
        logger.logError('Statistics service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const cashbookStatisticsService = async (query, page, pageSize) => {
    try {
        const receiptCategories = ['payment', 'other_income'];
        const paymentCategories = [
            'refund',
            'compensation',
            'labor_cost',
            'operation_cost',
            'other_expense',
        ];

        let fromDate = null;
        let toDate = null;
        if (query?.dateRange) {
            fromDate = new Date(query.dateRange[0]);
            toDate = new Date(query.dateRange[1]);
            toDate.setHours(23, 59, 59, 999);
        }
        const orderTypeCondition = {};
        if (query?.type === 'order') {
            orderTypeCondition.order_id = { [Op.ne]: null };
        } else if (query?.type === 'consignment') {
            orderTypeCondition.consignment_id = { [Op.ne]: null };
        }
        let openingBalance = 0;
        if (fromDate && !isNaN(fromDate)) {
            const receiptBeforePeriod =
                (await Transaction.sum('value', {
                    where: {
                        status: 'completed',
                        type: 'receipt',
                        category: { [Op.in]: receiptCategories },
                        record_date: { [Op.lt]: fromDate },
                        ...orderTypeCondition,
                    },
                })) || 0;

            const paymentBeforePeriod =
                (await Transaction.sum('value', {
                    where: {
                        status: 'completed',
                        type: 'payment',
                        category: { [Op.in]: paymentCategories },
                        record_date: { [Op.lt]: fromDate },
                        ...orderTypeCondition,
                    },
                })) || 0;

            openingBalance = receiptBeforePeriod - paymentBeforePeriod;
        }
        const periodConditions = {
            status: 'completed',
            ...orderTypeCondition,
        };

        if (fromDate && toDate && !isNaN(fromDate) && !isNaN(toDate)) {
            periodConditions.record_date = {
                [Op.between]: [fromDate, toDate],
            };
        }

        const totalReceipt =
            (await Transaction.sum('value', {
                where: {
                    ...periodConditions,
                    type: 'receipt',
                    category: { [Op.in]: receiptCategories },
                },
            })) || 0;

        const countReceipt = await Transaction.count({
            where: {
                ...periodConditions,
                type: 'receipt',
                category: { [Op.in]: receiptCategories },
            },
        });

        const totalPayment =
            (await Transaction.sum('value', {
                where: {
                    ...periodConditions,
                    type: 'payment',
                    category: { [Op.in]: paymentCategories },
                },
            })) || 0;

        const countPayment = await Transaction.count({
            where: {
                ...periodConditions,
                type: 'payment',
                category: { [Op.in]: paymentCategories },
            },
        });

        const totalRevenue = totalReceipt - totalPayment;
        const closingBalance = openingBalance + totalRevenue;
        const today = new Date();
        const startOfToday = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate(),
            0,
            0,
            0,
            0
        );
        const endOfToday = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate(),
            23,
            59,
            59,
            999
        );

        const todayConditions = {
            status: 'completed',
            record_date: { [Op.between]: [startOfToday, endOfToday] },
            ...orderTypeCondition,
        };

        const todayReceipt =
            (await Transaction.sum('value', {
                where: {
                    ...todayConditions,
                    type: 'receipt',
                    category: { [Op.in]: receiptCategories },
                },
            })) || 0;

        const todayPayment =
            (await Transaction.sum('value', {
                where: {
                    ...todayConditions,
                    type: 'payment',
                    category: { [Op.in]: paymentCategories },
                },
            })) || 0;

        const todayRevenue = todayReceipt - todayPayment;
        const revenueConditions = {
            ...periodConditions,
            [Op.or]: [
                { type: 'receipt', category: { [Op.in]: receiptCategories } },
                { type: 'payment', category: { [Op.in]: paymentCategories } },
            ],
        };

        const byCategory = await Transaction.findAll({
            attributes: [
                'type',
                'category',
                [sequelize.fn('SUM', sequelize.col('value')), 'total'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
            ],
            where: revenueConditions,
            group: ['type', 'category'],
            raw: true,
        });

        const offset = (page - 1) * pageSize;
        const transactions = await Transaction.findAll({
            where: revenueConditions,
            include: [
                {
                    model: Customer,
                    as: 'customer',
                    attributes: ['id', 'name'],
                },
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'name'],
                },
            ],
            order: [['record_date', 'DESC']],
            limit: pageSize,
            offset: offset,
        });

        const totalTransactions = await Transaction.count({
            where: revenueConditions,
        });

        let totalCommodityMoneyTQ = 0;
        let totalCommodityMoneyVN = 0;
        let totalShippingFee = 0;
        const orderConditions = {};
        if (query?.dateRange) {
            orderConditions.create_at = { [Op.between]: query.dateRange };
        }

        if (query.type !== 'consignment') {
            totalCommodityMoneyTQ =
                (await Order.sum('commodity_money', {
                    where: orderConditions,
                })) || 0;

            const orders = await Order.findAll({
                attributes: [
                    'commodity_money',
                    'applicable_rate',
                    'shipping_fee',
                    'shipping_discount',
                ],
                where: orderConditions,
            });

            totalCommodityMoneyVN = orders.reduce((sum, order) => {
                return sum + order.commodity_money * order.applicable_rate;
            }, 0);

            totalShippingFee = orders.reduce((sum, order) => {
                return sum + order.shipping_fee * (1 - order.shipping_discount / 100);
            }, 0);
        }

        if (query.type !== 'order') {
            const consignments = await Consignment.findAll({
                attributes: ['shipping_fee', 'shipping_discount'],
                where: orderConditions,
            });

            totalShippingFee += consignments.reduce((sum, consignment) => {
                return sum + consignment.shipping_fee * (1 - consignment.shipping_discount / 100);
            }, 0);
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                statistics: {
                    openingBalance: openingBalance,
                    closingBalance: closingBalance,
                    countReceipt: countReceipt,
                    countPayment: countPayment,
                    count: countReceipt + countPayment,
                    totalReceipt: totalReceipt,
                    totalPayment: totalPayment,
                    totalRevenue: totalRevenue,
                    todayReceipt: todayReceipt,
                    todayPayment: todayPayment,
                    todayRevenue: todayRevenue,
                    totalCommodityMoneyTQ: totalCommodityMoneyTQ,
                    totalCommodityMoneyVN: totalCommodityMoneyVN,
                    totalShippingFee: totalShippingFee,
                },
                byCategory: byCategory,
                transactions: transactions,
                totalTransactions: totalTransactions,
            },
        };
    } catch (error) {
        logger.logError('Statistics service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const profitStatisticsService = async (query, page, pageSize) => {
    try {
        const conditions = await normalQuery(query);
        const revenue = {};

        if (query.type !== 'consignment') {
            revenue.totalOrder = await Order.count({
                where: conditions,
            });

            revenue.totalRevenueOrder = await Order.sum('total_amount', {
                where: conditions,
            });

            const orders = await Order.findAll({
                attributes: [
                    'commodity_money',
                    'applicable_rate',
                    'original_rate',
                    'shipping_fee',
                    'shipping_discount',
                    'weight',
                    'original_weight_fee',
                    'total_amount',
                    'actual_payment_amount',
                ],
                where: conditions,
            });

            revenue.totalActualPaymentTQ = orders.reduce((sum, order) => {
                return sum + (order.actual_payment_amount || 0);
            }, 0);

            revenue.totalActualPaymentVN = orders.reduce((sum, order) => {
                return sum + (order.actual_payment_amount || 0) * order.applicable_rate;
            }, 0);

            revenue.totalShippingFee = orders.reduce((sum, order) => {
                return sum + order.shipping_fee * (1 - order.shipping_discount / 100);
            }, 0);

            revenue.totalProfit = orders.reduce((sum, order) => {
                return (
                    sum +
                    order.total_amount -
                    (order.actual_payment_amount || 0) * order.applicable_rate -
                    order.weight * order.original_weight_fee
                );
            }, 0);
        }

        if (query.type !== 'order') {
            revenue.totalConsignment = await Consignment.count({
                where: conditions,
            });

            revenue.totalRevenueConsignment = await Consignment.sum('total_amount', {
                where: conditions,
            });

            const consignments = await Consignment.findAll({
                attributes: [
                    'shipping_fee',
                    'shipping_discount',
                    'weight',
                    'original_weight_fee',
                    'total_amount',
                ],
                where: conditions,
            });

            revenue.totalConsignmentShippingFee = consignments.reduce((sum, consignment) => {
                return sum + consignment.shipping_fee * (1 - consignment.shipping_discount / 100);
            }, 0);

            revenue.totalConsignmentProfit = consignments.reduce((sum, consignment) => {
                return (
                    sum +
                    consignment.total_amount -
                    consignment.weight * consignment.original_weight_fee
                );
            }, 0);
        }

        if (revenue) {
            return {
                ...responseCodes.GET_DATA_SUCCESS,
                DT: {
                    statistics: {
                        count: (revenue?.totalOrder || 0) + (revenue?.totalConsignment || 0),
                        totalRevenue:
                            (revenue?.totalRevenueOrder || 0) +
                            (revenue?.totalRevenueConsignment || 0),
                        totalActualPaymentTQ: revenue?.totalActualPaymentTQ || 0,
                        totalActualPaymentVN: revenue?.totalActualPaymentVN || 0,
                        totalShippingFee:
                            (revenue?.totalShippingFee || 0) +
                            (revenue?.totalConsignmentShippingFee || 0),
                        totalProfit:
                            (revenue?.totalProfit || 0) + (revenue?.totalConsignmentProfit || 0),
                    },
                },
            };
        } else {
            return responseCodes.NOT_FOUND;
        }
    } catch (error) {
        logger.logError('Statistics service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const debtStatisticsService = async (query, page, pageSize) => {
    try {
        const conditions = {};

        if (query.employee && query.employee !== 'all') {
            conditions.employee_id = query.employee;
        }

        conditions.balance = {
            [Op.lt]: 0,
        };

        const customers = await Customer.findAndCountAll({
            attributes: ['id', 'name', 'balance', 'phone', 'accumulation', 'create_at'],
            where: conditions,
            include: [
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['name'],
                },
            ],
            order: [['create_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                customers,
            },
        };
    } catch (error) {
        logger.logError('Statistics service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    revenueStatisticsService,
    profitStatisticsService,
    debtStatisticsService,
    getOrderService,
    cashbookStatisticsService,
};
