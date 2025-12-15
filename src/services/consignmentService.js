require('dotenv').config();

const { QueryTypes } = require('sequelize');
const sequelize = require('../config/sequelize');
const Consignment = sequelize.models.Consignment;
const BOL = sequelize.models.BOL;
const History = sequelize.models.History;
const Employee = sequelize.models.Employee;
const Warehouse = sequelize.models.Warehouse;
const Customer = sequelize.models.Customer;
const Transaction = sequelize.models.Transaction;
const responseCodes = require('../utils/responseTypes');
const { refundTransactionService } = require('./transactionService');
const { Sequelize, Op } = require('sequelize');
const logger = require('../config/logger');

const createConsignmentService = async (customerId, data, transaction) => {
    const managedTransaction = transaction || (await sequelize.transaction());
    const isManagedTransaction = !transaction;
    try {
        const lastConsignment = await Consignment.findOne(
            {
                order: [['id', 'DESC']],
                attributes: ['id'],
                limit: 1,
            },
            { transaction: managedTransaction }
        );

        const bol = await BOL.findOne(
            { where: { bol_code: data.bol_code } },
            { managedTransaction }
        );
        if (bol) {
            return responseCodes.BOL_EXISTS;
        }

        let newConsignmentId = 'KG0001';
        if (lastConsignment) {
            const lastNumber = parseInt(lastConsignment.id.replace('KG', ''), 10);
            newConsignmentId = `KG${String(lastNumber + 1).padStart(4, '0')}`;
        }

        // Xử lý destination_warehouse_id
        let destinationWarehouseId = data.destination_warehouse_id;

        // Nếu không có destination_warehouse_id, lấy từ default_warehouse_id của customer
        if (!destinationWarehouseId) {
            const customer = await Customer.findOne({
                where: { id: customerId },
                attributes: ['default_warehouse_id'],
                transaction: managedTransaction,
            });
            destinationWarehouseId = customer?.default_warehouse_id || null;
        }

        // Validate destination_warehouse_id nếu có
        if (destinationWarehouseId) {
            const warehouse = await Warehouse.findOne({
                where: { id: destinationWarehouseId },
                transaction: managedTransaction,
            });
            if (!warehouse) {
                if (isManagedTransaction) {
                    await managedTransaction.rollback();
                }
                return {
                    EC: 1,
                    EM: 'Kho đích không tồn tại',
                    status: 400,
                };
            }
            if (!warehouse.is_active) {
                if (isManagedTransaction) {
                    await managedTransaction.rollback();
                }
                return {
                    EC: 1,
                    EM: `Kho "${warehouse.name}" hiện không hoạt động`,
                    status: 400,
                };
            }
            if (warehouse.type !== 'destination') {
                if (isManagedTransaction) {
                    await managedTransaction.rollback();
                }
                return {
                    EC: 1,
                    EM: `Kho "${warehouse.name}" không phải là kho đích (destination)`,
                    status: 400,
                };
            }
        }

        const result = await Consignment.create(
            {
                id: newConsignmentId,
                customer_id: customerId,
                destination_warehouse_id: destinationWarehouseId,
                status: data?.status || 'shop_shipping',
                note: data?.note,
                weight: data?.weight,
            },
            { transaction: managedTransaction }
        );

        await BOL.create(
            {
                consignment_id: result.id,
                bol_code: data.bol_code,
                status: data?.status || 'shop_shipping',
            },
            { transaction: managedTransaction }
        );

        if (isManagedTransaction) {
            await managedTransaction.commit();
        }

        // Lấy thông tin consignment kèm warehouse để trả về
        const consignmentWithWarehouse = await Consignment.findOne({
            where: { id: newConsignmentId },
            include: [
                {
                    model: Warehouse,
                    as: 'destinationWarehouse',
                    attributes: ['id', 'name', 'code', 'address'],
                },
            ],
        });

        return {
            ...responseCodes.CREATE_ORDER_SUCCESS,
            DT: {
                consignment: consignmentWithWarehouse || result,
            },
        };
    } catch (error) {
        if (isManagedTransaction && managedTransaction.rollback) {
            await managedTransaction.rollback();
        }
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllConsignmentService = async (page, pageSize) => {
    try {
        const consignments = await Consignment.findAndCountAll({
            order: [['update_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                consignments,
            },
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getConsignmentByCustomerIdService = async (customerId, page, pageSize) => {
    try {
        const offset = (page - 1) * pageSize;
        const limit = pageSize;

        const consignments = await Consignment.findAndCountAll({
            where: { customer_id: customerId },
            order: [['update_at', 'DESC']],
            limit,
            offset,
            include: [{ model: BOL, as: 'bol', attributes: ['bol_code'] }],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                consignments,
            },
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getConsignmentByIdService = async (user, id) => {
    try {
        let consignment;
        // Warehouse includes cho cả customer và employee/admin
        const warehouseIncludes = [
            {
                model: Warehouse,
                as: 'sourceWarehouse',
                attributes: ['id', 'name', 'code', 'address', 'region'],
            },
            {
                model: Warehouse,
                as: 'destinationWarehouse',
                attributes: ['id', 'name', 'code', 'address', 'region'],
            },
            {
                model: Warehouse,
                as: 'currentWarehouse',
                attributes: ['id', 'name', 'code', 'address', 'region'],
            },
        ];

        if (user.role === 'customer') {
            consignment = await Consignment.findOne({
                where: { id: id, customer_id: user.id },
                include: [
                    { model: BOL, as: 'bol', attributes: ['bol_code'] },
                    {
                        model: History,
                        as: 'histories',
                        include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                    },
                    ...warehouseIncludes,
                ],
            });
        } else {
            consignment = await Consignment.findOne({
                where: { id },
                include: [
                    { model: BOL, as: 'bol', attributes: ['bol_code'] },
                    { model: Customer, as: 'customer', attributes: ['id', 'name'] },
                    {
                        model: History,
                        as: 'histories',
                        include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                    },
                    ...warehouseIncludes,
                ],
            });
        }
        if (!consignment) {
            return responseCodes.NOT_FOUND;
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                consignment,
            },
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const queryConsignmentService = async (user, query, page, pageSize) => {
    try {
        const conditions = {};
        if (query) {
            if (user.role === 'customer') {
                conditions.customer_id = user.id;
            } else if (query?.customer) {
                conditions.customer_id = query.customer;
            }

            if (query?.status && query.status !== 'all') {
                conditions.status = query.status;
            }
            if (query?.search) {
                conditions[Op.or] = [
                    { customer_id: { [Op.like]: `%${query.search}%` } },
                    { id: { [Op.like]: `%${query.search}%` } },
                    Sequelize.literal(`EXISTS (
                        SELECT 1 FROM bols AS bol
                        WHERE bol.consignment_id = Consignment.id AND bol.bol_code LIKE '%${query.search}%'
                    )`),
                ];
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
        }

        const consignments = await Consignment.findAndCountAll({
            where: conditions,
            order: [['update_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            distinct: true,
            include: [
                { model: BOL, as: 'bol', attributes: ['bol_code'] },
                { model: Customer, as: 'customer', attributes: ['id', 'name'] },
                {
                    model: History,
                    as: 'histories',
                    include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                },
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                consignments,
            },
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateConsignmentService = async (user, id, data) => {
    try {
        const consignment = await Consignment.findOne({ where: { id } });
        if (!consignment) {
            return responseCodes.NOT_FOUND;
        }
        await consignment.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                consignment,
            },
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const cancelConsignmentService = async (user, id) => {
    try {
        const consignment = await Consignment.findOne({ where: { id } });
        if (!consignment) {
            return responseCodes.ORDER_NOT_FOUND;
        }
        const status = ['exported', 'cancelled'];
        if (status.includes(consignment.status)) {
            return responseCodes.UNPROFITABLE;
        }
        await consignment.update({ status: 'cancelled' }, { user });
        if (consignment.amount_paid > 0) {
            const refunData = {
                customer_id: consignment.customer_id,
                value: consignment.amount_paid,
                type: 'refund',
                content: 'Hoàn tiền cho đơn hàng ' + consignment.id,
                employee_id: user.id,
            };
            await refundTransactionService(refunData);
        }

        return {
            ...responseCodes.UPDATE_SUCCESS,
            consignment,
        };
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const customerCancelConsignmentService = async (user, id) => {
    try {
        const consignment = await Consignment.findOne({ where: { id, customer_id: user.id } });
        if (!consignment) {
            return responseCodes.ORDER_NOT_FOUND;
        }
        if (consignment.statusv === 'shop_shipping') {
            await consignment.update({ status: 'cancelled' });
            if (consignment.amount_paid > 0) {
                const refunData = {
                    customer_id: consignment.customer_id,
                    value: consignment.amount_paid,
                    type: 'refund',
                    content: 'Hoàn tiền cho đơn hàng ' + consignment.id,
                };
                await refundTransactionService(refunData);
            }
        } else {
            return responseCodes.UNPROFITABLE;
        }
        await consignment.update({ status: 'cancelled' });
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteConsignmentService = async (id) => {
    try {
        const consignment = await Consignment.findOne({ where: { id } });
        if (!consignment) {
            return responseCodes.NOT_FOUND;
        }

        if (consignment.status !== 'shop_shipping') {
            return responseCodes.UNPROFITABLE;
        }
        await consignment.destroy();
        return responseCodes.DELETE_SUCCESS;
    } catch (error) {
        logger.logError('Consignment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Xác nhận thanh toán đơn ký gửi
 * @param {Object} user - Nhân viên thực hiện
 * @param {string} consignmentId - ID đơn ký gửi
 * @param {Object} data - { amount, payment_method, record_date, content, notes }
 */
const confirmConsignmentPaymentService = async (user, consignmentId, data) => {
    const transaction = await sequelize.transaction();
    try {
        const consignment = await Consignment.findOne({
            where: { id: consignmentId },
            transaction,
        });

        if (!consignment) {
            await transaction.rollback();
            return responseCodes.NOT_FOUND;
        }

        const paymentAmount = parseInt(data.amount, 10);
        if (paymentAmount <= 0) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Số tiền thanh toán phải lớn hơn 0',
                status: 400,
            };
        }

        // Kiểm tra số tiền còn nợ
        const outstandingAmount = parseInt(consignment.outstanding_amount, 10) || 0;
        if (paymentAmount > outstandingAmount) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: `Số tiền thanh toán (${paymentAmount}) vượt quá số tiền còn nợ (${outstandingAmount})`,
                status: 400,
            };
        }

        const customer = await Customer.findOne({
            where: { id: consignment.customer_id },
            transaction,
        });

        // Tính toán
        const newAmountPaid = (parseInt(consignment.amount_paid, 10) || 0) + paymentAmount;
        const totalAmount = parseInt(consignment.total_amount, 10) || 0;
        const newBalance = parseInt(customer.balance, 10) - paymentAmount;

        // Cho phép số dư âm (công nợ khách hàng) khi admin xác nhận thanh toán

        // Cập nhật consignment
        await consignment.update(
            {
                amount_paid: newAmountPaid,
            },
            { transaction, user }
        );

        // Cập nhật số dư khách hàng
        await customer.update(
            {
                balance: newBalance,
            },
            { transaction }
        );

        // Tạo transaction record
        await Transaction.create(
            {
                customer_id: consignment.customer_id,
                employee_id: user.id,
                value: paymentAmount,
                balance_after: newBalance,
                type: 'receipt',
                category: 'payment',
                content: data.content || `Thanh toán đơn ký gửi ${consignmentId}`,
                status: 'completed',
                consignment_id: consignmentId,
                record_date: data.record_date || new Date(),
                payment_method: data.payment_method || 'balance',
                approved_by: user.id,
                approved_at: new Date(),
            },
            { transaction }
        );

        // Cập nhật tích lũy khách hàng
        await customer.update(
            {
                accumulation: (parseInt(customer.accumulation, 10) || 0) + paymentAmount,
            },
            { transaction }
        );

        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            EM: 'Thanh toán đơn ký gửi thành công',
            DT: { consignment },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Consignment payment service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

/**
 * Lấy lịch sử thanh toán của đơn ký gửi
 * @param {string} consignmentId - ID đơn ký gửi
 */
const getConsignmentPaymentHistoryService = async (consignmentId) => {
    try {
        const transactions = await Transaction.findAll({
            where: {
                consignment_id: consignmentId,
                type: 'receipt',
                category: 'payment',
                status: 'completed',
            },
            include: [
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'name', 'username'],
                },
            ],
            order: [['create_at', 'DESC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                transactions,
            },
        };
    } catch (error) {
        logger.logError('Get consignment payment history error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createConsignmentService,
    getAllConsignmentService,
    getConsignmentByCustomerIdService,
    getConsignmentByIdService,
    queryConsignmentService,
    updateConsignmentService,
    cancelConsignmentService,
    customerCancelConsignmentService,
    deleteConsignmentService,
    confirmConsignmentPaymentService,
    getConsignmentPaymentHistoryService,
};
