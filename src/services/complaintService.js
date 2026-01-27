require('dotenv').config();

const sequelize = require('../config');
const Consignment = sequelize.models.Consignment;
const Order = sequelize.models.Order;
const Complaint = sequelize.models.Complaint;
const Employee = sequelize.models.Employee;
const Customer = sequelize.models.Customer;
const History = sequelize.models.History;
const responseCodes = require('../utils/responseTypes');
const { Op, Sequelize } = require('sequelize');
const logger = require('../config/logger');

const createComplaintService = async (customerId, data) => {
    try {
        if (data.order_id) {
            const order = await Order.findOne({ where: { id: data.order_id } });
            if (!order) {
                return responseCodes.ORDER_NOT_FOUND;
            }
        }

        if (data.consignment_id) {
            const consignment = await Consignment.findOne({ where: { id: data.consignment_id } });
            if (!consignment) {
                return responseCodes.ORDER_NOT_FOUND;
            }
        }

        data.status = 'pending';
        data.customer_id = customerId;

        const result = await Complaint.create(data);

        return {
            ...responseCodes.CREATE_COMPLAINT_SUCCES,
            DT: {
                complaint: result,
            },
        };
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllComplaintService = async (page, pageSize) => {
    try {
        const complaints = await Complaint.findAndCountAll({
            order: [['update_at', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                complaints,
            },
        };
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const queryComplaintService = async (user, query, page, pageSize) => {
    try {
        const conditions = {};
        if (user.role === 'customer') {
            conditions.customer_id = user.id;
        } else if (query?.customer) {
            conditions.customer_id = query.customer;
        }

        if (query?.status && query.status !== 'all') {
            conditions.status = query.status;
        }

        if (query?.search) {
            conditions[Op.or] = [{ customer_id: { [Op.like]: `%${query.search}%` } }];
        }

        if (query?.dateRange) {
            const fromDate = new Date(query.dateRange[0]);
            const toDate = new Date(query.dateRange[1]);

            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.update_at = {
                    [Op.between]: [fromDate, toDate],
                };
            }
        }

        const complaints = await Complaint.findAndCountAll({
            order: [['update_at', 'DESC']],
            distinct: true,
            include: [
                {
                    model: Customer,
                    as: 'customer',
                    attributes: ['name', 'id'],
                },
                {
                    model: History,
                    as: 'histories',
                    include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                },
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['name'],
                },
            ],
            where: conditions,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                complaints,
            },
        };
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getComplaintsByCustomerIdService = async (customerId, page, pageSize) => {
    try {
        const complaints = await Complaint.findAndCountAll({
            where: { customer_id: customerId },
            order: [['update_at', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
            include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                complaints,
            },
        };
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateComplaintService = async (id, user, data) => {
    try {
        const complaint = await Complaint.findOne({ where: { id } });
        if (!complaint) {
            return responseCodes.NOT_FOUND;
        }
        await complaint.update(data, { user });
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                complaint,
            },
        };
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteComplaintService = async (user, id) => {
    try {
        const complaint = await Complaint.findOne({ where: { id } });
        if (!complaint) {
            return responseCodes.NOT_FOUND;
        }

        await complaint.update({ status: 'cancelled' }, { user });
        return responseCodes.DELETE_ORDER_SUCCESS;
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const confirmProcessService = async (user, id) => {
    try {
        const complaint = await Complaint.findOne({ where: { id } });
        if (!complaint) {
            return responseCodes.NOT_FOUND;
        }

        if (complaint.status !== 'pending') {
            return responseCodes.COMPLAINT_ALREADY_PROCESSED;
        }

        await complaint.update({ status: 'processing', employee_id: user.id }, { user });
        return responseCodes.CONFIRM_PROCESS_SUCCESS;
    } catch (error) {
        logger.logError('Complaint service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getComplaintsByOrderIdService = async (orderId, user) => {
    try {
        // Nếu là customer, kiểm tra quyền sở hữu đơn hàng
        if (user?.userType === 'customer') {
            const order = await Order.findOne({ where: { id: orderId } });
            if (!order || order.customer_id !== user.id) {
                return responseCodes.FORBIDDEN;
            }
        }

        const complaints = await Complaint.findAll({
            where: { order_id: orderId },
            order: [['create_at', 'DESC']],
            include: [
                { model: Employee, as: 'employee', attributes: ['id', 'name'] },
                { model: Customer, as: 'customer', attributes: ['id', 'name'] },
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { complaints },
        };
    } catch (error) {
        logger.logError('Get complaints by order error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getComplaintsByConsignmentIdService = async (consignmentId) => {
    try {
        const complaints = await Complaint.findAll({
            where: { consignment_id: consignmentId },
            order: [['create_at', 'DESC']],
            include: [
                { model: Employee, as: 'employee', attributes: ['id', 'name'] },
                { model: Customer, as: 'customer', attributes: ['id', 'name'] },
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { complaints },
        };
    } catch (error) {
        logger.logError('Get complaints by consignment error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getComplaintByIdService = async (id) => {
    try {
        const complaint = await Complaint.findOne({
            where: { id },
            include: [
                { model: Employee, as: 'employee', attributes: ['id', 'name'] },
                { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone', 'email'] },
                {
                    model: Order,
                    as: 'order',
                    attributes: ['id', 'status', 'total_amount', 'amount_paid'],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount', 'amount_paid'],
                },
                {
                    model: History,
                    as: 'histories',
                    include: [{ model: Employee, as: 'employee', attributes: ['id', 'name'] }],
                    order: [['create_at', 'DESC']],
                },
            ],
        });

        if (!complaint) {
            return responseCodes.NOT_FOUND;
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { complaint },
        };
    } catch (error) {
        logger.logError('Get complaint by id error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const completeComplaintService = async (user, id, data) => {
    try {
        const complaint = await Complaint.findOne({ where: { id } });
        if (!complaint) {
            return responseCodes.NOT_FOUND;
        }

        if (complaint.status !== 'processing') {
            return { ...responseCodes.INVALID, EM: 'Khiếu nại chưa được tiếp nhận xử lý' };
        }

        await complaint.update(
            {
                status: 'completed',
                note: data.note || complaint.note,
            },
            { user }
        );

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { complaint },
        };
    } catch (error) {
        logger.logError('Complete complaint error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createComplaintService,
    getAllComplaintService,
    getComplaintsByCustomerIdService,
    updateComplaintService,
    deleteComplaintService,
    confirmProcessService,
    queryComplaintService,
    getComplaintsByOrderIdService,
    getComplaintsByConsignmentIdService,
    getComplaintByIdService,
    completeComplaintService,
};
