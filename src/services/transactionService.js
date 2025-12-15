require('dotenv').config();

const sequelize = require('../config');
const Transaction = sequelize.models.Transaction;
const Consignment = sequelize.models.Consignment;
const Order = sequelize.models.Order;
const Customer = sequelize.models.Customer;
const Employee = sequelize.models.Employee;
const AnonymousConsignment = sequelize.models.AnonymousConsignment;
const OrderReturn = sequelize.models.OrderReturn;
const responseCodes = require('../utils/responseTypes');
const { Op } = require('sequelize');
const logger = require('../config/logger');

const withdrawTransactionService = async (user, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const customer = await Customer.findOne({ where: { id: user.id } }, { dbTransaction });

        const customerBalance = parseInt(customer.balance, 10);
        const transactionValue = parseInt(data.value, 10);

        data.balance_after = parseInt(customerBalance - transactionValue, 10);
        if (data.balance_after < 0) {
            return responseCodes.BALANCE_NOT_ENOUGH;
        }

        data.customer_id = user.id;
        data.type = 'payment';
        data.category = 'withdraw';
        data.status = 'processing';
        data.content = `KH ${user.id} rút tiền về tài khoản ${data.bank_account}, ngân hàng ${data.bank}, chủ sở hữu ${data.bank_owner}, note: ${data.note}`;
        data.payment_method = 'bank_transfer';

        await customer.update({ balance: data.balance_after }, { dbTransaction });

        const result = await Transaction.create(data, { dbTransaction });

        await dbTransaction.commit();

        return {
            ...responseCodes.CREATE_TRANSACTION_SUCCESS,
            DT: {
                transaction: result,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const createTransactionService = async (user, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const customer = await Customer.findOne(
            { where: { id: data.customer_id } },
            { dbTransaction }
        );

        // Determine type and category based on operation
        if (data.category === 'deposit') {
            data.type = 'receipt';
            data.balance_after = parseInt(customer.balance, 10) + parseInt(data.value, 10);
        }

        if (data.category === 'withdraw') {
            data.type = 'payment';
            data.balance_after = parseInt(customer.balance, 10) - parseInt(data.value, 10);
            if (data.balance_after < 0) {
                return responseCodes.BALANCE_NOT_ENOUGH;
            }
        }

        data.status = 'completed';
        data.employee_id = user.id;
        data.approved_by = user.id;
        data.approved_at = new Date();

        await customer.update({ balance: data.balance_after }, { dbTransaction });
        const result = await Transaction.create(data, { dbTransaction });

        await dbTransaction.commit();
        return {
            ...responseCodes.CREATE_TRANSACTION_SUCCESS,
            DT: {
                transaction: result,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const depositTransactionService = async (user, data) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const customer = await Customer.findOne({ where: { id: user.id } }, { dbTransaction });
        const order = await Order.findOne(
            { where: { id: data.order_id, customer_id: user.id } },
            { dbTransaction }
        );

        const deposit = Math.round(
            (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate -
                order.amount_paid
        );
        if (data.value !== deposit) {
            return responseCodes.INVALID;
        }

        if (customer.balance < data.value) {
            return responseCodes.BALANCE_NOT_ENOUGH;
        } else {
            data.balance_after = parseInt(customer.balance, 10) - parseInt(data.value, 10);
        }
        data.customer_id = user.id;
        data.type = 'receipt';
        data.category = 'payment';
        data.content = 'Đặt cọc đơn hàng ' + order.id;
        data.order_id = order.id;

        data.status = 'completed';
        const amount_paid = order.amount_paid + data.value;

        await customer.update({ balance: data.balance_after }, { dbTransaction });
        await order.update({ status: 'deposited', amount_paid: amount_paid }, { dbTransaction });
        const result = await Transaction.create(data, { dbTransaction });

        await dbTransaction.commit();
        return {
            ...responseCodes.CREATE_TRANSACTION_SUCCESS,
            DT: {
                transaction: result,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const paymentTransactionService = async (data, transaction) => {
    try {
        const customer = await Customer.findOne({ where: { id: data.customer_id }, transaction });
        data.balance_after = parseInt(customer.balance, 10) - parseInt(data.value, 10);
        data.type = 'receipt';
        data.category = data.category || 'payment';
        data.status = 'completed';

        await Transaction.create(data, { transaction });
        await customer.update({ balance: data.balance_after }, { transaction });

        return responseCodes.CREATE_TRANSACTION_SUCCESS;
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const refundTransactionService = async (data, dbTransaction) => {
    try {
        const customer = await Customer.findOne(
            { where: { id: data.customer_id } },
            { dbTransaction }
        );
        data.balance_after = parseInt(customer.balance, 10) + parseInt(data.value, 10);
        data.type = 'payment';
        data.category = 'refund';
        data.status = 'completed';
        data.payment_method = 'balance';

        await Transaction.create(data, { dbTransaction });
        await customer.update({ balance: data.balance_after }, { dbTransaction });

        return responseCodes.CREATE_TRANSACTION_SUCCESS;
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const compensationTransactionService = async (data, dbTransaction) => {
    try {
        const customer = await Customer.findOne(
            { where: { id: data.customer_id } },
            { dbTransaction }
        );
        data.balance_after = parseInt(customer.balance, 10) + parseInt(data.value, 10);
        data.type = 'payment';
        data.category = 'compensation';
        data.status = 'completed';
        data.payment_method = 'balance';

        await Transaction.create(data, { dbTransaction });
        await customer.update({ balance: data.balance_after }, { dbTransaction });

        return responseCodes.CREATE_TRANSACTION_SUCCESS;
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getTransactionsByStatusService = async (status, page, pageSize) => {
    try {
        const transactions = await Transaction.findAll({
            where: { status: status },
            include: [
                { model: Order, as: 'order' },
                { model: Consignment, as: 'consignment' },
                { model: AnonymousConsignment, as: 'anonymous' },
                { model: OrderReturn, as: 'orderReturn' },
            ],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        if (!transactions || transactions.length === 0) {
            return responseCodes.NOT_FOUND;
        }

        const formattedTransactions = transactions.map((transaction) => {
            let linkedEntity = null;

            if (transaction.order) {
                linkedEntity = {
                    type: 'order',
                    data: transaction.order,
                };
            } else if (transaction.consignment) {
                linkedEntity = {
                    type: 'consignment',
                    data: transaction.consignment,
                };
            } else if (transaction.anonymous) {
                linkedEntity = {
                    type: 'anonymous',
                    data: transaction.anonymous,
                };
            } else if (transaction.orderReturn) {
                linkedEntity = {
                    type: 'return',
                    data: transaction.orderReturn,
                };
            }

            return {
                id: transaction.id,
                type: transaction.type,
                category: transaction.category,
                status: transaction.status,
                value: transaction.value,
                record_date: transaction.record_date,
                linkedEntity: linkedEntity,
            };
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                transactions: formattedTransactions,
            },
        };
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const approveTransactionService = async (user, id) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const transaction = await Transaction.findOne({ where: { id } }, { dbTransaction });
        if (!transaction) {
            return responseCodes.NOT_FOUND;
        }

        if (transaction.status !== 'processing') {
            return responseCodes.INVALID;
        }

        await transaction.update(
            {
                status: 'completed',
                employee_id: user.id,
                approved_by: user.id,
                approved_at: new Date(),
            },
            { dbTransaction }
        );

        await dbTransaction.commit();
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const cancelTransactionService = async (user, id) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const transaction = await Transaction.findOne({ where: { id } }, { dbTransaction });
        const customer = await Customer.findOne(
            { where: { id: transaction.customer_id } },
            { dbTransaction }
        );
        if (!transaction) {
            return responseCodes.NOT_FOUND;
        }

        if (transaction.status !== 'processing') {
            return responseCodes.INVALID;
        }

        const employeeId = user.role === 'customer' ? null : user.id;

        const transactionValue = parseInt(transaction.value, 10);
        const customerBalance = parseInt(customer.balance, 10);

        await transaction.update(
            { status: 'cancelled', employee_id: employeeId },
            { dbTransaction }
        );

        // Nếu là giao dịch rút tiền (type=payment, category=withdraw), hoàn lại tiền cho khách
        if (transaction.type === 'payment' && transaction.category === 'withdraw') {
            await Transaction.create(
                {
                    customer_id: transaction.customer_id,
                    type: 'receipt',
                    category: 'refund',
                    value: transactionValue,
                    status: 'completed',
                    content: `Hoàn tiền do yêu cầu rút tiền #${transaction.id} bị hủy`,
                    employee_id: employeeId,
                    balance_after: customerBalance + transactionValue,
                },
                { dbTransaction }
            );

            await customer.update(
                { balance: customerBalance + transactionValue },
                { dbTransaction }
            );
        }

        await dbTransaction.commit();
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllTransactionsService = async (page, pageSize) => {
    try {
        const transactions = await Transaction.findAndCountAll({
            offset: (page - 1) * pageSize,
            limit: pageSize,
            order: [['create_at', 'DESC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                transactions,
            },
        };
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getTransactionByCustomerIdService = async (customerId, page, pageSize) => {
    try {
        const transactions = await Transaction.findAndCountAll({
            where: { customer_id: customerId },
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                transactions,
            },
        };
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const queryTransactionService = async (user, query) => {
    try {
        const conditions = {};
        const page = parseInt(query.page) || 1;
        const pageSize = parseInt(query.pageSize) || 50;
        if (user.role === 'customer') {
            conditions.customer_id = user.id;
        }

        if (query.status && query.status.length > 0) {
            conditions.status = {
                [Op.in]: query.status,
            };
        }

        if (query.type && query.type.length > 0) {
            conditions.type = {
                [Op.in]: query.type,
            };
        }

        if (query.category && query.category.length > 0) {
            conditions.category = {
                [Op.in]: query.category,
            };
        }

        if (query.search) {
            conditions[Op.or] = [
                { customer_id: { [Op.like]: `%${query.search}%` } },
                { id: { [Op.like]: `%${query.search}%` } },
                { content: { [Op.like]: `%${query.search}%` } },
            ];
        }

        if (query?.dateRange) {
            const fromDate = new Date(query.dateRange[0]);
            const toDate = new Date(query.dateRange[1]);

            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.create_at = {
                    [Op.between]: [fromDate, toDate],
                };
            }
        }

        // Filter by record_date if provided
        if (query?.recordDateRange) {
            const fromDate = new Date(query.recordDateRange[0]);
            const toDate = new Date(query.recordDateRange[1]);

            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.record_date = {
                    [Op.between]: [fromDate, toDate],
                };
            }
        }

        const transactions = await Transaction.findAndCountAll({
            order: [['update_at', 'DESC']],
            include: [
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'username'],
                },
                {
                    model: Customer,
                    as: 'customer',
                    attributes: ['id', 'name'],
                },
                {
                    model: Employee,
                    as: 'approver',
                    attributes: ['id', 'username'],
                },
                {
                    model: Order,
                    as: 'order',
                    attributes: ['id', 'status', 'total_amount'],
                },
                {
                    model: OrderReturn,
                    as: 'orderReturn',
                    attributes: ['id', 'status', 'refund_amount'],
                },
            ],
            where: conditions,
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });
        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                transactions,
            },
        };
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateRecordDateService = async (user, id, recordDate) => {
    const dbTransaction = await sequelize.transaction();
    try {
        const transaction = await Transaction.findOne({ where: { id } }, { dbTransaction });
        if (!transaction) {
            return responseCodes.NOT_FOUND;
        }

        await transaction.update({ record_date: recordDate }, { dbTransaction });

        await dbTransaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                transaction,
            },
        };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getRevenueReportService = async (query) => {
    try {
        const conditions = {
            status: 'completed',
        };

        if (query?.dateRange) {
            const fromDate = new Date(query.dateRange[0]);
            const toDate = new Date(query.dateRange[1]);

            if (!isNaN(fromDate) && !isNaN(toDate)) {
                conditions.record_date = {
                    [Op.between]: [fromDate, toDate],
                };
            }
        }

        // Lọc theo khách hàng
        if (query?.customer_id) {
            conditions.customer_id = query.customer_id;
        }

        // Tính tổng thu (receipt) - đây là doanh thu
        const totalReceipt =
            (await Transaction.sum('value', {
                where: {
                    ...conditions,
                    type: 'receipt',
                },
            })) || 0;

        // Tính tổng chi (payment)
        const totalPayment =
            (await Transaction.sum('value', {
                where: {
                    ...conditions,
                    type: 'payment',
                },
            })) || 0;

        // Thống kê theo category
        const byCategory = await Transaction.findAll({
            attributes: [
                'type',
                'category',
                [sequelize.fn('SUM', sequelize.col('value')), 'total'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
            ],
            where: conditions,
            group: ['type', 'category'],
            raw: true,
        });

        // Lấy danh sách giao dịch phiếu thu chi tiết
        const receiptTransactions = await Transaction.findAll({
            where: {
                ...conditions,
                type: 'receipt',
            },
            include: [
                {
                    model: Customer,
                    as: 'customer',
                    attributes: ['id', 'name'],
                },
            ],
            order: [['record_date', 'DESC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                summary: {
                    totalReceipt,
                    totalPayment,
                    netRevenue: totalReceipt - totalPayment,
                },
                byCategory,
                receiptTransactions,
            },
        };
    } catch (error) {
        logger.logError('Transaction service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    withdrawTransactionService,
    createTransactionService,
    depositTransactionService,
    getTransactionsByStatusService,
    refundTransactionService,
    compensationTransactionService,
    paymentTransactionService,
    approveTransactionService,
    cancelTransactionService,
    getAllTransactionsService,
    getTransactionByCustomerIdService,
    queryTransactionService,
    updateRecordDateService,
    getRevenueReportService,
};
