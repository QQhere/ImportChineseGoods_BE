require('dotenv').config();

const sequelize = require('../config');
const Order = sequelize.models.Order;
const Consignment = sequelize.models.Consignment;
const Complaint = sequelize.models.Complaint;
const DeliveryNote = sequelize.models.DeliveryNote;
const Customer = sequelize.models.Customer;
const BOL = sequelize.models.BOL;
const History = sequelize.models.History;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');

const { Op } = require('sequelize');

const getOverviewService = async (user) => {
    try {
        if (user.role === 'warehouse') {
            const deliveryNoteCount = await DeliveryNote.count({
                where: {
                    status: 'not exported',
                    update_at: {
                        [Op.gt]: new Date(new Date().setHours(0, 0, 0, 0)),
                    },
                },
            });

            const warehouseVN =
                (await Order.count({
                    where: {
                        status: 'destination_warehouse_received',
                    },
                })) +
                (await Consignment.count({
                    where: {
                        status: 'destination_warehouse_received',
                    },
                }));

            const warehouseTQ =
                (await Order.count({
                    where: {
                        status: 'source_warehouse_received',
                    },
                })) +
                (await Consignment.count({
                    where: {
                        status: 'source_warehouse_received',
                    },
                }));

            return {
                ...responseCodes.GET_DATA_SUCCESS,
                DT: {
                    deliveryNoteCount,
                    warehouseVN,
                    warehouseTQ,
                },
            };
        }
        const ordersCount = await Order.count({
            where: {
                status: {
                    [Op.notIn]: ['returned', 'cancelled'],
                },
            },
        });

        const consignmentsCount = await Consignment.count({
            where: {
                status: {
                    [Op.notIn]: ['returned', 'cancelled'],
                },
            },
        });

        const complaintsCount = await Complaint.count({
            where: {
                status: {
                    [Op.notIn]: ['completed', 'cancelled'],
                },
            },
        });

        const dailyOrderRevenue = await Order.sum('total_amount', {
            where: {
                status: { [Op.notIn]: ['cancelled', 'returned'] },
                create_at: {
                    [Op.gt]: new Date(new Date().setHours(0, 0, 0, 0)),
                },
            },
        });

        const dailyConsignmentsRevenue = await Consignment.sum('total_amount', {
            where: {
                status: { [Op.notIn]: ['cancelled', 'returned'] },
                create_at: {
                    [Op.gt]: new Date(new Date().setHours(0, 0, 0, 0)),
                },
            },
        });

        const dailyRevenue = dailyOrderRevenue + dailyConsignmentsRevenue;

        const deliveryNoteCount = await DeliveryNote.count({
            where: {
                status: 'not exported',
                update_at: {
                    [Op.gt]: new Date(new Date().setHours(0, 0, 0, 0)),
                },
            },
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                ordersCount,
                consignmentsCount,
                complaintsCount,
                dailyRevenue,
            },
        };
    } catch (error) {
        logger.logError('AdminData service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllCustomerService = async () => {
    try {
        const customers = await Customer.findAll({
            attributes: ['id', 'name'],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                customers,
            },
        };
    } catch (error) {
        logger.logError('AdminData service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getCustomerService = async (query) => {
    const customerConditions = {};

    if (query?.search) {
        customerConditions[Op.or] = [
            { id: { [Op.like]: `%${query.search}%` } },
            { name: { [Op.like]: `%${query.search}%` } },
        ];
    }

    const customers = await Customer.findAll({
        where: customerConditions,
        attributes: ['id', 'name'],
        limit: 10,
    });

    return {
        ...responseCodes.GET_DATA_SUCCESS,
        DT: {
            customers,
        },
    };
};

const getOrderByCustomerService = async ({ customer, type, status }) => {
    try {
        let orders = [];

        if (type === 'order') {
            orders = await Order.findAndCountAll({
                where: {
                    customer_id: customer,
                    status: status,
                },
                distinct: true,
                attributes: [
                    'id',
                    'total_amount',
                    'status',
                    'amount_paid',
                    'outstanding_amount',
                    'update_at',
                    'weight',
                ],
                include: [
                    {
                        model: BOL,
                        as: 'bol',
                        attributes: ['bol_code'],
                    },
                    {
                        model: History,
                        as: 'histories',
                    },
                ],
                order: [['update_at', 'DESC']],
            });
        } else {
            orders = await Consignment.findAndCountAll({
                where: {
                    customer_id: customer,
                    status: status,
                },
                distinct: true,
                attributes: [
                    'id',
                    'total_amount',
                    'status',
                    'amount_paid',
                    'outstanding_amount',
                    'update_at',
                    'weight',
                ],
                include: [
                    {
                        model: BOL,
                        as: 'bol',
                        attributes: ['bol_code'],
                    },
                    {
                        model: History,
                        as: 'histories',
                    },
                ],
                order: [['update_at', 'DESC']],
            });
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orders,
            },
        };
    } catch (error) {
        logger.logError('AdminData service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Service lấy dữ liệu biểu đồ cho dashboard
 * @param {number} days - Số ngày cần lấy dữ liệu (mặc định 30)
 */
const getChartDataService = async (days = 30) => {
    try {
        // Helper function format date sang YYYY-MM-DD theo local timezone
        const formatLocalDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        const endDate = new Date();
        endDate.setHours(23, 59, 59, 999); // Cuối ngày hôm nay

        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days + 1);
        startDate.setHours(0, 0, 0, 0);

        // Tạo mảng các ngày (bao gồm hôm nay)
        const dateLabels = [];
        const currentDate = new Date(startDate);
        while (currentDate <= endDate) {
            dateLabels.push(formatLocalDate(currentDate));
            currentDate.setDate(currentDate.getDate() + 1);
        }

        // Lấy dữ liệu doanh thu theo ngày tạo đơn (không tính đơn hủy/trả hàng)
        const revenueByDay = await sequelize.query(
            `SELECT
                DATE(create_at) as date,
                SUM(total_amount) as revenue,
                COUNT(*) as count,
                'order' as type
            FROM orders
            WHERE status NOT IN ('cancelled', 'returned')
                AND create_at >= :startDate
            GROUP BY DATE(create_at)

            UNION ALL

            SELECT
                DATE(create_at) as date,
                SUM(total_amount) as revenue,
                COUNT(*) as count,
                'consignment' as type
            FROM consignments
            WHERE status NOT IN ('cancelled', 'returned')
                AND create_at >= :startDate
            GROUP BY DATE(create_at)`,
            {
                replacements: { startDate },
                type: sequelize.QueryTypes.SELECT,
            }
        );

        // Lấy số lượng đơn mới theo ngày
        const ordersByDay = await sequelize.query(
            `SELECT
                DATE(create_at) as date,
                COUNT(*) as count,
                'order' as type
            FROM orders
            WHERE create_at >= :startDate
            GROUP BY DATE(create_at)

            UNION ALL

            SELECT
                DATE(create_at) as date,
                COUNT(*) as count,
                'consignment' as type
            FROM consignments
            WHERE create_at >= :startDate
            GROUP BY DATE(create_at)`,
            {
                replacements: { startDate },
                type: sequelize.QueryTypes.SELECT,
            }
        );

        // Helper function để format date thành YYYY-MM-DD (local timezone)
        const formatDateString = (dateValue) => {
            if (!dateValue) {
                return null;
            }
            if (dateValue instanceof Date) {
                return formatLocalDate(dateValue);
            }
            // Nếu là string, cố gắng parse
            const d = new Date(dateValue);
            if (!isNaN(d.getTime())) {
                return formatLocalDate(d);
            }
            return String(dateValue).split('T')[0];
        };

        // Xử lý dữ liệu doanh thu
        const revenueData = dateLabels.map((date) => {
            const orderRevenue = revenueByDay.find(
                (r) => formatDateString(r.date) === date && r.type === 'order'
            );
            const consignmentRevenue = revenueByDay.find(
                (r) => formatDateString(r.date) === date && r.type === 'consignment'
            );
            return {
                date,
                orderRevenue: parseFloat(orderRevenue?.revenue || 0),
                consignmentRevenue: parseFloat(consignmentRevenue?.revenue || 0),
                totalRevenue:
                    parseFloat(orderRevenue?.revenue || 0) +
                    parseFloat(consignmentRevenue?.revenue || 0),
            };
        });

        // Xử lý dữ liệu số lượng đơn
        const ordersData = dateLabels.map((date) => {
            const orderCount = ordersByDay.find(
                (r) => formatDateString(r.date) === date && r.type === 'order'
            );
            const consignmentCount = ordersByDay.find(
                (r) => formatDateString(r.date) === date && r.type === 'consignment'
            );
            return {
                date,
                orderCount: parseInt(orderCount?.count || 0),
                consignmentCount: parseInt(consignmentCount?.count || 0),
                totalCount:
                    parseInt(orderCount?.count || 0) + parseInt(consignmentCount?.count || 0),
            };
        });

        // Thống kê theo trạng thái đơn hàng
        const orderStatusStats = await Order.findAll({
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            where: {
                status: {
                    [Op.notIn]: ['cancelled'],
                },
            },
            group: ['status'],
            raw: true,
        });

        const consignmentStatusStats = await Consignment.findAll({
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            where: {
                status: {
                    [Op.notIn]: ['cancelled'],
                },
            },
            group: ['status'],
            raw: true,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                revenueData,
                ordersData,
                orderStatusStats,
                consignmentStatusStats,
            },
        };
    } catch (error) {
        logger.logError('Chart data service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    getOverviewService,
    getAllCustomerService,
    getCustomerService,
    getOrderByCustomerService,
    getChartDataService,
};
