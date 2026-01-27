require('dotenv').config();

const sequelize = require('../config');
const OrderReturn = sequelize.models.OrderReturn;
const Order = sequelize.models.Order;
const Consignment = sequelize.models.Consignment;
const Customer = sequelize.models.Customer;
const Complaint = sequelize.models.Complaint;
const Transaction = sequelize.models.Transaction;
const Warehouse = sequelize.models.Warehouse;
const Employee = sequelize.models.Employee;
const History = sequelize.models.History;
const responseCodes = require('../utils/responseTypes');
const { Op } = require('sequelize');
const logger = require('../config/logger');

const createOrderReturnService = async (user, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        let customer_id = null;
        let entity_type = 'order';

        if (data.order_id) {
            const order = await Order.findOne({
                where: { id: data.order_id },
                transaction: dbTransaction,
            });
            if (!order) {
                await dbTransaction.rollback();
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy đơn hàng' };
            }

            // Nếu là loại trả hàng + hoàn tiền, chỉ cho phép khi đơn hàng đã xuất kho
            if (data.type === 'return_refund' && order.status !== 'exported') {
                await dbTransaction.rollback();
                return {
                    ...responseCodes.INVALID,
                    EM: 'Chỉ có thể tạo đơn trả hàng + hoàn tiền khi đơn hàng đã xuất kho',
                };
            }

            customer_id = order.customer_id;
            entity_type = 'order';
        } else if (data.consignment_id) {
            const consignment = await Consignment.findOne({
                where: { id: data.consignment_id },
                transaction: dbTransaction,
            });
            if (!consignment) {
                await dbTransaction.rollback();
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy đơn ký gửi' };
            }
            customer_id = consignment.customer_id;
            entity_type = 'consignment';
            data.type = 'refund_only';
        } else {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Cần cung cấp order_id hoặc consignment_id' };
        }

        if (data.complaint_id) {
            const complaint = await Complaint.findOne({
                where: { id: data.complaint_id },
                transaction: dbTransaction,
            });
            if (!complaint) {
                await dbTransaction.rollback();
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy khiếu nại' };
            }
        }

        let amountPaid = 0;
        if (data.order_id) {
            const order = await Order.findOne({
                where: { id: data.order_id },
                attributes: ['amount_paid'],
                transaction: dbTransaction,
            });
            amountPaid = parseInt(order?.amount_paid || 0, 10);
        } else if (data.consignment_id) {
            const consignment = await Consignment.findOne({
                where: { id: data.consignment_id },
                attributes: ['amount_paid'],
                transaction: dbTransaction,
            });
            amountPaid = parseInt(consignment?.amount_paid || 0, 10);
        }

        const whereCondition = {
            status: { [Op.ne]: 'cancelled' },
        };
        if (data.order_id) {
            whereCondition.order_id = data.order_id;
        } else {
            whereCondition.consignment_id = data.consignment_id;
        }

        const totalRequestedRefund =
            (await OrderReturn.sum('refund_amount', {
                where: whereCondition,
                transaction: dbTransaction,
            })) || 0;

        const requestedRefundAmount = parseInt(data.refund_amount || 0, 10);
        const availableRefund = amountPaid - totalRequestedRefund;

        if (requestedRefundAmount > availableRefund) {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: `Số tiền hoàn vượt quá số tiền có thể hoàn. Đã thanh toán: ${amountPaid.toLocaleString()}đ, Đã yêu cầu hoàn: ${totalRequestedRefund.toLocaleString()}đ, Còn có thể hoàn: ${availableRefund.toLocaleString()}đ`,
            };
        }

        // Nếu là refund_only thì status = processing ngay (không cần chờ gửi hàng)
        const returnType = data.type || 'refund_only';
        const initialStatus = returnType === 'refund_only' ? 'processing' : 'pending';

        const orderReturn = await OrderReturn.create(
            {
                order_id: data.order_id || null,
                consignment_id: data.consignment_id || null,
                entity_type,
                complaint_id: data.complaint_id || null,
                type: returnType,
                refund_amount: data.refund_amount || 0,
                reason: data.reason,
                customer_note: data.customer_note || null,
                staff_note: data.staff_note || null,
                warehouse_id: data.warehouse_id || null,
                created_by: user.id,
                status: initialStatus,
            },
            { transaction: dbTransaction, user }
        );

        await dbTransaction.commit();

        const result = await OrderReturn.findOne({
            where: { id: orderReturn.id },
            include: [
                { model: Order, as: 'order', attributes: ['id', 'status', 'total_amount'] },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount'],
                },
                { model: Employee, as: 'creator', attributes: ['id', 'name'] },
            ],
        });

        return {
            ...responseCodes.CREATE_SUCCESS,
            DT: { orderReturn: result },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateReturnStatusService = async (user, id, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id },
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        if (orderReturn.type !== 'return_refund') {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Đơn này không yêu cầu trả hàng' };
        }

        const updateData = {};

        if (data.return_status) {
            updateData.return_status = data.return_status;
            if (data.return_status === 'received') {
                updateData.received_at = new Date();
            }
            // Cập nhật status đơn sang processing khi bắt đầu xử lý
            if (['shipping', 'received', 'inspecting'].includes(data.return_status)) {
                updateData.status = 'processing';
            }
        }

        if (data.shipping_carrier) {
            updateData.shipping_carrier = data.shipping_carrier;
        }
        if (data.pickup_address) {
            updateData.pickup_address = data.pickup_address;
        }
        if (data.pickup_contact_name) {
            updateData.pickup_contact_name = data.pickup_contact_name;
        }
        if (data.pickup_contact_phone) {
            updateData.pickup_contact_phone = data.pickup_contact_phone;
        }
        if (data.warehouse_id) {
            updateData.warehouse_id = data.warehouse_id;
        }

        await orderReturn.update(updateData, { transaction: dbTransaction, user });

        await dbTransaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const inspectReturnService = async (user, id, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id },
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        if (orderReturn.return_status !== 'received') {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Cần nhận hàng trước khi kiểm tra' };
        }

        // Xác định return_status dựa vào kết quả kiểm tra
        const isInspectionComplete = ['accepted', 'partial_accepted', 'rejected'].includes(
            data.inspection_status
        );

        await orderReturn.update(
            {
                return_status: isInspectionComplete ? 'inspection_done' : 'inspecting',
                status: isInspectionComplete ? 'processing' : orderReturn.status,
                inspection_status: data.inspection_status,
                inspection_note: data.inspection_note || null,
                inspection_images: data.inspection_images || [],
                inspected_by: user.id,
                inspected_at: new Date(),
            },
            { transaction: dbTransaction, user }
        );

        await dbTransaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const processRefundService = async (user, id, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
            ],
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        if (orderReturn.type === 'return_refund') {
            if (!['accepted', 'partial_accepted'].includes(orderReturn.inspection_status)) {
                await dbTransaction.rollback();
                return {
                    ...responseCodes.INVALID,
                    EM: 'Cần kiểm tra và chấp nhận hàng trả trước khi hoàn tiền',
                };
            }
        }

        const customer_id = orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
        const customer = await Customer.findOne({
            where: { id: customer_id },
            transaction: dbTransaction,
        });

        if (!customer) {
            await dbTransaction.rollback();
            return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy khách hàng' };
        }

        // Nếu có điều chỉnh tổng số tiền hoàn, cập nhật trước
        let currentRefundAmount = parseInt(orderReturn.refund_amount || 0, 10);
        const originalTotal =
            orderReturn.order?.total_amount || orderReturn.consignment?.total_amount || 0;

        if (data.adjusted_refund_amount !== undefined && data.adjusted_refund_amount !== null) {
            const adjustedAmount = parseInt(data.adjusted_refund_amount, 10);
            const originalRefundAmount = parseInt(orderReturn.refund_amount || 0, 10);
            const alreadyRefunded = parseInt(orderReturn.refunded_amount || 0, 10);

            // Không được nhỏ hơn số tiền đã hoàn
            if (adjustedAmount < alreadyRefunded) {
                await dbTransaction.rollback();
                return {
                    ...responseCodes.INVALID,
                    EM: `Số tiền hoàn điều chỉnh không được nhỏ hơn số tiền đã hoàn (${alreadyRefunded.toLocaleString('vi-VN')}đ)`,
                };
            }
            // Không được lớn hơn số tiền hoàn ban đầu (chỉ được giảm, không được tăng)
            if (adjustedAmount > originalRefundAmount) {
                await dbTransaction.rollback();
                return {
                    ...responseCodes.INVALID,
                    EM: `Số tiền hoàn điều chỉnh không được vượt quá số tiền hoàn ban đầu (${originalRefundAmount.toLocaleString('vi-VN')}đ)`,
                };
            }
            currentRefundAmount = adjustedAmount;
            // Cập nhật refund_amount
            await orderReturn.update(
                { refund_amount: adjustedAmount },
                { transaction: dbTransaction, user, skipInfoChangeHistory: true }
            );
        }

        const refundAmount = parseInt(data.refund_amount || 0, 10);
        if (refundAmount <= 0) {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Số tiền hoàn phải lớn hơn 0' };
        }

        const remainingRefund = currentRefundAmount - parseInt(orderReturn.refunded_amount || 0, 10);
        if (refundAmount > remainingRefund) {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: `Số tiền hoàn không được vượt quá ${remainingRefund.toLocaleString('vi-VN')}đ (số tiền còn lại cần hoàn)`,
            };
        }

        const totalRefundedAfter = parseInt(orderReturn.refunded_amount || 0, 10) + refundAmount;
        if (totalRefundedAfter > parseInt(originalTotal, 10)) {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: `Tổng số tiền hoàn không được vượt quá tổng tiền đơn gốc (${parseInt(originalTotal, 10).toLocaleString('vi-VN')}đ)`,
            };
        }

        const newBalance = parseInt(customer.balance || 0, 10) + refundAmount;

        await Transaction.create(
            {
                customer_id,
                type: 'payment',
                category: 'refund',
                payment_method: 'balance',
                value: refundAmount,
                balance_after: newBalance,
                status: 'completed',
                content: `Hoàn tiền đơn trả hàng #${orderReturn.id}`,
                return_id: orderReturn.id,
                order_id: orderReturn.order_id,
                consignment_id: orderReturn.consignment_id,
                employee_id: user.id,
                approved_by: user.id,
                approved_at: new Date(),
                record_date: new Date(),
            },
            { transaction: dbTransaction }
        );

        await customer.update({ balance: newBalance }, { transaction: dbTransaction });

        const newRefundedAmount = parseInt(orderReturn.refunded_amount || 0, 10) + refundAmount;
        const isFullyRefunded = newRefundedAmount >= currentRefundAmount;

        logger.info('[REFUND] Process refund calculation', {
            return_id: orderReturn.id,
            refund_amount: orderReturn.refund_amount,
            currentRefundAmount,
            refunded_amount_before: orderReturn.refunded_amount,
            refundAmount,
            newRefundedAmount,
            isFullyRefunded,
            new_refund_status: isFullyRefunded ? 'refunded' : 'partial_refunded',
        });

        await orderReturn.update(
            {
                refunded_amount: newRefundedAmount,
                refund_status: isFullyRefunded ? 'refunded' : 'partial_refunded',
                refunded_at: new Date(),
                refunded_by: user.id,
                status: isFullyRefunded ? 'completed' : 'processing',
                completed_at: isFullyRefunded ? new Date() : null,
            },
            { transaction: dbTransaction, user }
        );

        await dbTransaction.commit();

        // Reload để lấy data mới nhất
        await orderReturn.reload();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                orderReturn,
                refunded_amount: refundAmount,
                new_balance: newBalance,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const cancelOrderReturnService = async (user, id, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
            ],
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        if (orderReturn.refund_status === 'refunded') {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Không thể hủy đơn đã hoàn tiền toàn bộ' };
        }

        // Nếu đã hoàn một phần tiền, cần trừ lại từ balance của khách
        const refundedAmount = parseInt(orderReturn.refunded_amount || 0, 10);
        let deductedFromBalance = 0;

        if (refundedAmount > 0) {
            const customer_id = orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
            const customer = await Customer.findOne({
                where: { id: customer_id },
                transaction: dbTransaction,
            });

            if (!customer) {
                await dbTransaction.rollback();
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy khách hàng' };
            }

            const currentBalance = parseInt(customer.balance || 0, 10);

            // Kiểm tra xem balance có đủ để trừ không
            if (currentBalance < refundedAmount) {
                await dbTransaction.rollback();
                return {
                    ...responseCodes.INVALID,
                    EM: `Không thể hủy đơn. Số dư khách hàng (${currentBalance.toLocaleString('vi-VN')}đ) không đủ để thu hồi số tiền đã hoàn (${refundedAmount.toLocaleString('vi-VN')}đ)`,
                };
            }

            // Trừ tiền từ balance
            const newBalance = currentBalance - refundedAmount;
            await customer.update({ balance: newBalance }, { transaction: dbTransaction });

            // Tạo transaction ghi nhận việc thu hồi tiền
            await Transaction.create(
                {
                    customer_id,
                    type: 'receipt',
                    category: 'other_income',
                    payment_method: 'balance',
                    value: refundedAmount,
                    balance_after: newBalance,
                    status: 'completed',
                    content: `Thu hồi tiền hoàn do hủy đơn trả hàng #${orderReturn.id}`,
                    return_id: orderReturn.id,
                    order_id: orderReturn.order_id,
                    consignment_id: orderReturn.consignment_id,
                    employee_id: user.id,
                    approved_by: user.id,
                    approved_at: new Date(),
                    record_date: new Date(),
                },
                { transaction: dbTransaction }
            );

            deductedFromBalance = refundedAmount;
        }

        const updateData = {
            status: 'cancelled',
            refund_status: 'cancelled',
            staff_note: data.staff_note || orderReturn.staff_note,
        };

        if (orderReturn.type === 'return_refund' && orderReturn.return_status !== 'not_required') {
            updateData.return_status = 'not_required';
            updateData.inspection_status = 'not_required';
        }

        await orderReturn.update(updateData, { transaction: dbTransaction, user });

        await dbTransaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                orderReturn,
                deducted_from_balance: deductedFromBalance,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const queryOrderReturnsService = async (user, query) => {
    try {
        const conditions = {};
        const page = parseInt(query.page) || 1;
        const pageSize = parseInt(query.pageSize) || 50;

        // Nếu là customer, chỉ xem order returns của mình
        if (user?.userType === 'customer') {
            conditions.customer_id = user.id;
        }

        if (query.entity_type) {
            conditions.entity_type = query.entity_type;
        }

        if (query.type) {
            conditions.type = query.type;
        }

        if (query.status && query.status.length > 0) {
            conditions.status = {
                [Op.in]: Array.isArray(query.status) ? query.status : [query.status],
            };
        }

        if (query.refund_status) {
            conditions.refund_status = query.refund_status;
        }

        if (query.search) {
            conditions[Op.or] = [
                { return_code: { [Op.like]: `%${query.search}%` } },
                { order_id: { [Op.like]: `%${query.search}%` } },
                { consignment_id: { [Op.like]: `%${query.search}%` } },
                { reason: { [Op.like]: `%${query.search}%` } },
            ];
        }

        if (query.dateRange && query.dateRange.length === 2) {
            const fromDate = new Date(query.dateRange[0]);
            const toDate = new Date(query.dateRange[1]);
            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.create_at = { [Op.between]: [fromDate, toDate] };
            }
        }

        const orderReturns = await OrderReturn.findAndCountAll({
            order: [['update_at', 'DESC']],
            include: [
                {
                    model: Order,
                    as: 'order',
                    attributes: ['id', 'status', 'total_amount', 'customer_id', 'payment_status'],
                    include: [
                        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
                    ],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount', 'customer_id'],
                    include: [
                        { model: Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
                    ],
                },
                { model: Complaint, as: 'complaint', attributes: ['id', 'type', 'description'] },
                { model: Warehouse, as: 'warehouse', attributes: ['id', 'name'] },
                { model: Employee, as: 'creator', attributes: ['id', 'name'] },
            ],
            where: conditions,
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orderReturns: orderReturns.rows,
                total: orderReturns.count,
                page,
                pageSize,
            },
        };
    } catch (error) {
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderReturnByIdService = async (user, id) => {
    try {
        const BOL = sequelize.models.BOL;

        const orderReturn = await OrderReturn.findOne({
            where: { id },
            include: [
                {
                    model: Order,
                    as: 'order',
                    include: [{ model: Customer, as: 'customer' }],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    include: [{ model: Customer, as: 'customer' }],
                },
                { model: Complaint, as: 'complaint' },
                { model: Warehouse, as: 'warehouse' },
                { model: Employee, as: 'creator', attributes: ['id', 'name'] },
                { model: Employee, as: 'inspector', attributes: ['id', 'name'] },
                { model: Employee, as: 'refunder', attributes: ['id', 'name'] },
                {
                    model: BOL,
                    as: 'bols',
                    attributes: ['bol_code', 'status'],
                },
                {
                    model: History,
                    as: 'histories',
                    order: [['action_time', 'DESC']],
                    limit: 20,
                },
            ],
        });

        if (!orderReturn) {
            return responseCodes.NOT_FOUND;
        }

        if (user.role === 'customer') {
            const orderCustomerId =
                orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
            if (orderCustomerId !== user.id) {
                return { ...responseCodes.FORBIDDEN, EM: 'Bạn không có quyền xem đơn này' };
            }
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderReturnByCodeService = async (returnCode) => {
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { return_code: returnCode },
            include: [
                { model: Order, as: 'order', attributes: ['id', 'status'] },
                { model: Consignment, as: 'consignment', attributes: ['id', 'status'] },
                { model: Warehouse, as: 'warehouse', attributes: ['id', 'name', 'address'] },
            ],
        });

        if (!orderReturn) {
            return responseCodes.NOT_FOUND;
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderReturnStatsService = async (query) => {
    try {
        const conditions = {};

        if (query.dateRange && query.dateRange.length === 2) {
            const fromDate = new Date(query.dateRange[0]);
            const toDate = new Date(query.dateRange[1]);
            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.create_at = { [Op.between]: [fromDate, toDate] };
            }
        }

        const byStatus = await OrderReturn.findAll({
            attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            where: conditions,
            group: ['status'],
        });

        const byType = await OrderReturn.findAll({
            attributes: ['type', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
            where: conditions,
            group: ['type'],
        });

        const totalRefunded = await OrderReturn.sum('refunded_amount', {
            where: { ...conditions, refund_status: 'refunded' },
        });

        const pendingRefund = await OrderReturn.sum('refund_amount', {
            where: { ...conditions, refund_status: 'pending' },
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                byStatus,
                byType,
                totalRefunded: totalRefunded || 0,
                pendingRefund: pendingRefund || 0,
            },
        };
    } catch (error) {
        logger.logError('OrderReturn service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getCustomerOrderReturnsService = async (customerId, page = 1, pageSize = 20) => {
    try {
        const orderReturns = await OrderReturn.findAndCountAll({
            where: {
                [Op.or]: [
                    { '$order.customer_id$': customerId },
                    { '$consignment.customer_id$': customerId },
                ],
            },
            include: [
                {
                    model: Order,
                    as: 'order',
                    attributes: ['id', 'status', 'total_amount', 'customer_id'],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount', 'customer_id'],
                },
                { model: Warehouse, as: 'warehouse', attributes: ['id', 'name', 'address'] },
            ],
            order: [['create_at', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                returns: orderReturns.rows,
                total: orderReturns.count,
                page,
                pageSize,
            },
        };
    } catch (error) {
        logger.logError('Get customer order returns error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getCustomerOrderReturnByIdService = async (customerId, returnId) => {
    try {
        const BOL = sequelize.models.BOL;

        const orderReturn = await OrderReturn.findOne({
            where: { id: returnId },
            include: [
                {
                    model: Order,
                    as: 'order',
                    include: [{ model: Customer, as: 'customer' }],
                },
                {
                    model: Consignment,
                    as: 'consignment',
                    include: [{ model: Customer, as: 'customer' }],
                },
                { model: Complaint, as: 'complaint' },
                { model: Warehouse, as: 'warehouse' },
                {
                    model: BOL,
                    as: 'bols',
                    attributes: ['bol_code', 'status'],
                },
                {
                    model: History,
                    as: 'histories',
                    order: [['action_time', 'DESC']],
                    limit: 20,
                },
            ],
        });

        if (!orderReturn) {
            return responseCodes.NOT_FOUND;
        }

        const orderCustomerId =
            orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
        if (orderCustomerId !== customerId) {
            return { ...responseCodes.FORBIDDEN, EM: 'Bạn không có quyền xem đơn này' };
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        logger.logError('Get customer order return by id error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const customerUpdateReturnInfoService = async (customerId, returnId, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const BOL = sequelize.models.BOL;

        const orderReturn = await OrderReturn.findOne({
            where: { id: returnId },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
            ],
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        const orderCustomerId =
            orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
        if (orderCustomerId !== customerId) {
            await dbTransaction.rollback();
            return { ...responseCodes.FORBIDDEN, EM: 'Bạn không có quyền cập nhật đơn này' };
        }

        if (orderReturn.return_status !== 'pending') {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: 'Chỉ được cập nhật thông tin khi đơn đang chờ gửi hàng',
            };
        }

        if (orderReturn.type !== 'return_refund') {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Đơn này không yêu cầu trả hàng' };
        }

        const updateData = {};

        if (data.shipping_carrier) {
            updateData.shipping_carrier = data.shipping_carrier;
        }
        if (data.pickup_address) {
            updateData.pickup_address = data.pickup_address;
        }
        if (data.pickup_contact_name) {
            updateData.pickup_contact_name = data.pickup_contact_name;
        }
        if (data.pickup_contact_phone) {
            updateData.pickup_contact_phone = data.pickup_contact_phone;
        }
        if (data.customer_note) {
            updateData.customer_note = data.customer_note;
        }

        if (data.shipping_carrier && data.shipping_carrier !== 'other') {
            const timestamp = Date.now().toString(36).toUpperCase();
            const random = Math.random().toString(36).substring(2, 6).toUpperCase();
            const bolCode = `RT${timestamp}${random}`;

            await BOL.create(
                {
                    bol_code: bolCode,
                    return_id: orderReturn.id,
                    status: 'shop_shipping',
                    note: `Mã vận đơn trả hàng - Đơn ${orderReturn.id}`,
                },
                { transaction: dbTransaction }
            );

            updateData.return_status = 'shipping';
            updateData.status = 'processing';
        }

        await orderReturn.update(updateData, { transaction: dbTransaction });

        await dbTransaction.commit();

        const result = await OrderReturn.findOne({
            where: { id: returnId },
            include: [
                { model: Order, as: 'order', attributes: ['id', 'status', 'total_amount'] },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount'],
                },
                { model: Warehouse, as: 'warehouse', attributes: ['id', 'name', 'address'] },
                {
                    model: sequelize.models.BOL,
                    as: 'bols',
                    attributes: ['id', 'bol_code', 'status'],
                },
            ],
        });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { orderReturn: result },
        };
    } catch (error) {
        if (!dbTransaction.finished) {
            await dbTransaction.rollback();
        }
        logger.logError('Customer update return info error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const customerConfirmShippedService = async (customerId, returnId) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id: returnId },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
            ],
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        const orderCustomerId =
            orderReturn.order?.customer_id || orderReturn.consignment?.customer_id;
        if (orderCustomerId !== customerId) {
            await dbTransaction.rollback();
            return { ...responseCodes.FORBIDDEN, EM: 'Bạn không có quyền cập nhật đơn này' };
        }

        if (orderReturn.return_status !== 'pending') {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: 'Trạng thái đơn không hợp lệ để xác nhận gửi hàng',
            };
        }

        await orderReturn.update(
            { return_status: 'shipping', status: 'processing' },
            { transaction: dbTransaction }
        );

        await dbTransaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { orderReturn },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Customer confirm shipped error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateOrderReturnInfoService = async (user, returnId, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const orderReturn = await OrderReturn.findOne({
            where: { id: returnId },
            transaction: dbTransaction,
        });

        if (!orderReturn) {
            await dbTransaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        // Không cho phép sửa đơn đã hoàn tất hoặc đã hủy
        if (orderReturn.status === 'completed' || orderReturn.status === 'cancelled') {
            await dbTransaction.rollback();
            return {
                ...responseCodes.INVALID,
                EM: 'Không thể sửa đơn đã hoàn tất hoặc đã hủy',
            };
        }

        const updateData = {};
        const allowedFields = [
            'pickup_address',
            'pickup_contact_name',
            'pickup_contact_phone',
            'staff_note',
            'customer_note',
            'reason',
        ];

        for (const field of allowedFields) {
            if (data[field] !== undefined) {
                updateData[field] = data[field];
            }
        }

        if (Object.keys(updateData).length === 0) {
            await dbTransaction.rollback();
            return { ...responseCodes.INVALID, EM: 'Không có thông tin cần cập nhật' };
        }

        await orderReturn.update(updateData, { transaction: dbTransaction, user });

        await dbTransaction.commit();

        const result = await OrderReturn.findOne({
            where: { id: returnId },
            include: [
                { model: Order, as: 'order', attributes: ['id', 'status', 'total_amount'] },
                {
                    model: Consignment,
                    as: 'consignment',
                    attributes: ['id', 'status', 'total_amount'],
                },
                { model: Warehouse, as: 'warehouse', attributes: ['id', 'name', 'address'] },
                { model: Employee, as: 'creator', attributes: ['id', 'name'] },
            ],
        });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: { orderReturn: result },
        };
    } catch (error) {
        if (!dbTransaction.finished) {
            await dbTransaction.rollback();
        }
        logger.logError('Update order return info error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getRefundableAmountService = async (entityType, entityId) => {
    try {
        let amountPaid = 0;

        if (entityType === 'order') {
            const order = await Order.findOne({
                where: { id: entityId },
                attributes: ['amount_paid'],
            });
            if (!order) {
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy đơn hàng' };
            }
            amountPaid = parseInt(order.amount_paid || 0, 10);
        } else if (entityType === 'consignment') {
            const consignment = await Consignment.findOne({
                where: { id: entityId },
                attributes: ['amount_paid'],
            });
            if (!consignment) {
                return { ...responseCodes.NOT_FOUND, EM: 'Không tìm thấy đơn ký gửi' };
            }
            amountPaid = parseInt(consignment.amount_paid || 0, 10);
        } else {
            return { ...responseCodes.INVALID, EM: 'entity_type phải là order hoặc consignment' };
        }

        const whereCondition = {
            status: { [Op.ne]: 'cancelled' },
        };
        if (entityType === 'order') {
            whereCondition.order_id = entityId;
        } else {
            whereCondition.consignment_id = entityId;
        }

        const totalRequestedRefund =
            (await OrderReturn.sum('refund_amount', {
                where: whereCondition,
            })) || 0;

        const availableRefund = Math.max(0, amountPaid - totalRequestedRefund);

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                amount_paid: amountPaid,
                total_requested_refund: totalRequestedRefund,
                available_refund: availableRefund,
            },
        };
    } catch (error) {
        logger.logError('Get refundable amount error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createOrderReturnService,
    updateReturnStatusService,
    inspectReturnService,
    processRefundService,
    cancelOrderReturnService,
    queryOrderReturnsService,
    getOrderReturnByIdService,
    getOrderReturnByCodeService,
    getOrderReturnStatsService,
    getRefundableAmountService,
    updateOrderReturnInfoService,
    getCustomerOrderReturnsService,
    getCustomerOrderReturnByIdService,
    customerUpdateReturnInfoService,
    customerConfirmShippedService,
};
