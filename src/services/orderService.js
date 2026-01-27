require('dotenv').config();

const { QueryTypes, literal } = require('sequelize');
const sequelize = require('../config');
const BOL = sequelize.models.BOL;
const History = sequelize.models.History;
const Order = sequelize.models.Order;
const Product = sequelize.models.Product;
const Employee = sequelize.models.Employee;
const Warehouse = sequelize.models.Warehouse;
const Customer = sequelize.models.Customer;
const responseCodes = require('../utils/responseTypes');
const { refundTransactionService, paymentTransactionService } = require('./transactionService');
const Transaction = sequelize.models.Transaction;
const { getProductByIdService } = require('./productService');
const { Sequelize, Op } = require('sequelize');
const logger = require('../config/logger');

const createOrderService = async (customerId, data) => {
    const transaction = await sequelize.transaction();
    try {
        const lastOrder = await Order.findOne({
            order: [['id', 'DESC']],
            attributes: ['id'],
            transaction,
        });

        let newOrderId = 'DH0001';
        if (lastOrder) {
            const lastNumber = parseInt(lastOrder.id.replace('DH', ''), 10);

            if (lastNumber < 9999) {
                newOrderId = `DH${String(lastNumber + 1).padStart(4, '0')}`;
            } else {
                newOrderId = `DH${lastNumber + 1}`;
            }
        }

        const shop = data.products[0]?.shop;
        const allSameShop = data.products.every((product) => product.shop === shop);
        if (!allSameShop) {
            await transaction.rollback();
            return responseCodes.ORDER_DIFFERENT_SHOP;
        }

        data.number_of_product =
            data.products && Array.isArray(data.products)
                ? data.products.reduce((total, product) => total + product.quantity, 0)
                : 0;

        data.commodity_money =
            data.products && Array.isArray(data.products)
                ? data.products.reduce(
                      (total, product) => total + product.price * product.quantity,
                      0
                  )
                : 0;

        let destinationWarehouseId = data.destination_warehouse_id;

        if (!destinationWarehouseId) {
            const customer = await Customer.findOne({
                where: { id: customerId },
                attributes: ['default_warehouse_id'],
                transaction,
            });
            destinationWarehouseId = customer?.default_warehouse_id || null;
        }

        if (destinationWarehouseId) {
            const warehouse = await Warehouse.findOne({
                where: { id: destinationWarehouseId },
                transaction,
            });
            if (!warehouse) {
                await transaction.rollback();
                return {
                    EC: 1,
                    EM: 'Kho đích không tồn tại',
                    status: 400,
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
            if (warehouse.type !== 'destination') {
                await transaction.rollback();
                return {
                    EC: 1,
                    EM: `Kho "${warehouse.name}" không phải là kho đích (destination)`,
                    status: 400,
                };
            }
        }

        const result = await Order.create(
            {
                ...data,
                id: newOrderId,
                customer_id: customerId,
                status: 'waiting_deposit',
                destination_warehouse_id: destinationWarehouseId,
            },
            { transaction }
        );

        if (data.number_of_product === 0) {
            await transaction.rollback();
            return responseCodes.NOT_ENOUGH;
        }

        if (data.products && Array.isArray(data.products)) {
            for (const product of data.products) {
                const productData = getProductByIdService(product.id);
                if (productData.order_id) {
                    await transaction.rollback();
                    return responseCodes.PRODUCT_ALREADY_ORDERED;
                }
                await Product.update(
                    {
                        order_id: result.id,
                        quantity: product.quantity,
                        note: product.note,
                    },
                    { where: { id: product.id }, transaction }
                );
            }
        }

        await transaction.commit();

        const orderWithWarehouse = await Order.findOne({
            where: { id: newOrderId },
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
                order: orderWithWarehouse,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllOrderService = async (page, pageSize) => {
    try {
        const orders = await Order.findAndCountAll({
            order: [['update_at', 'DESC']],
            limit: pageSize,
            offset: (page - 1) * pageSize,
            include: [
                { model: BOL, as: 'bol', attributes: ['bol_code'] },
                { model: Product, as: 'products', attributes: ['image_url'], limit: 1 },
                { model: Customer, as: 'customer', attributes: ['name', 'id'] },
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orders,
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderByCustomerIdService = async (customerId, page, pageSize) => {
    try {
        const offset = (page - 1) * pageSize;
        const limit = pageSize;

        const orders = await Order.findAndCountAll({
            where: { customer_id: customerId },
            order: [['update_at', 'DESC']],
            limit,
            offset,
            include: [
                { model: BOL, as: 'bol', attributes: ['bol_code'] },
                { model: Product, as: 'products', attributes: ['image_url'], limit: 1 },
            ],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orders,
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderByIdService = async (user, id) => {
    try {
        let order;
        if (user.role === 'customer') {
            order = await Order.findOne({
                where: { id: id, customer_id: user.id },
                include: [
                    { model: Product, as: 'products' },
                    { model: BOL, as: 'bol' },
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
                    {
                        model: History,
                        as: 'histories',
                        include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                    },
                ],
                attributes: {
                    exclude: [
                        'original_rate',
                        'original_weight_fee',
                        'actual_payment_amount',
                        'negotiable_money',
                        'contract_code',
                    ],
                },
            });
        } else {
            order = await Order.findOne({
                where: { id },
                include: [
                    { model: Product, as: 'products' },
                    { model: BOL, as: 'bol' },
                    { model: Customer, as: 'customer', attributes: ['name', 'id'] },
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
                    {
                        model: History,
                        as: 'histories',
                        include: [{ model: Employee, as: 'employee', attributes: ['name'] }],
                    },
                ],
            });
        }
        if (!order) {
            return responseCodes.NOT_FOUND;
        }

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                order,
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const queryOrderService = async (user, query, page, pageSize) => {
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
            const searchPattern = `%${query.search.replace(/[%_]/g, '\\$&')}%`;
            conditions[Op.or] = [
                { customer_id: { [Op.like]: searchPattern } },
                { id: { [Op.like]: searchPattern } },
                { contract_code: { [Op.like]: searchPattern } },
                {
                    id: {
                        [Op.in]: literal(
                            `(SELECT order_id FROM bols WHERE bol_code LIKE ${sequelize.escape(searchPattern)})`
                        ),
                    },
                },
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

        const orders = await Order.findAndCountAll({
            order: [['update_at', 'DESC']],
            distinct: true,
            include: [
                {
                    model: BOL,
                    as: 'bol',
                    attributes: ['bol_code'],
                },
                {
                    model: Product,
                    as: 'products',
                    attributes: ['image_url'],
                    limit: 1,
                },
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
            ],
            where: conditions,
            limit: pageSize,
            offset: (page - 1) * pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orders,
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateOrderService = async (id, data) => {
    try {
        const order = await Order.findOne({ where: { id } });
        if (!order) {
            return responseCodes.NOT_FOUND;
        }
        await order.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order,
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const cancelOrderService = async (user, id) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({ where: { id }, transaction });
        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }
        const status = ['exported', 'cancelled'];
        if (status.includes(order.status)) {
            await transaction.rollback();
            return responseCodes.UNPROFITABLE;
        }
        await order.update({ status: 'cancelled' }, { transaction, user });
        if (order.amount_paid > 0) {
            const refunData = {
                customer_id: order.customer_id,
                value: order.amount_paid,
                type: 'refund',
                content: 'Hoàn tiền cho đơn hàng ' + order.id,
                employee_id: user.id,
            };
            await refundTransactionService(refunData, transaction);
        }

        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            order,
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const customerCancelOrderService = async (user, id) => {
    try {
        const order = await Order.findOne({ where: { id, customer_id: user.id } });
        if (!order) {
            return responseCodes.ORDER_NOT_FOUND;
        }
        const status = ['waiting_deposit', 'deposited'];
        if (status.includes(order.status)) {
            await order.update({ status: 'cancelled' });
            if (order.amount_paid > 0) {
                const refunData = {
                    customer_id: order.customer_id,
                    value: order.amount_paid,
                    type: 'refund',
                    content: 'Hoàn tiền cho đơn hàng ' + order.id,
                };
                await refundTransactionService(refunData);
            }
        } else {
            return responseCodes.UNPROFITABLE;
        }
        await order.update({ status: 'cancelled' });
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const assignContractCodeService = async (user, id, contractCode) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({ where: { id }, transaction });
        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        const orderCode = await Order.findOne({
            where: { contract_code: contractCode },
            transaction,
        });
        if (orderCode && orderCode.id !== id) {
            await transaction.rollback();
            return responseCodes.CONTRACT_CODE_EXISTED;
        }

        if (order.status === 'waiting_deposit') {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_DEPOSIT;
        }

        if (order.status === 'deposited') {
            await order.update(
                { contract_code: contractCode, status: 'ordering' },
                { transaction, user }
            );
        } else {
            await order.update({ contract_code: contractCode }, { transaction });
        }
        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            order,
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const approveOrderService = async (user, id) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({ where: { id }, transaction });
        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        if (order.status !== 'ordering') {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_ORDERING;
        }

        await order.update({ status: 'ordered' }, { transaction, user });

        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            order,
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const assignBOLService = async (user, id, bolCode) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({
            where: { id },
            include: [{ model: BOL, as: 'bol', attributes: ['bol_code'] }],
            transaction,
        });

        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        const bol = await BOL.findOne({ where: { bol_code: bolCode } });
        if (bol) {
            return responseCodes.BOL_EXISTS;
        }
        const statusList = ['waiting_deposit', 'deposited', 'ordering'];
        if (statusList.includes(order.status)) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_ORDERING;
        } else if (order.status === 'ordered') {
            await order.update({ status: 'shop_shipping' }, { transaction, user });

            const bolData = {
                order_id: id,
                bol_code: bolCode,
                status: 'shop_shipping',
            };
            await BOL.create(bolData, { transaction });
        } else {
            await BOL.update({ bol_code: bolCode }, { where: { order_id: id }, transaction });
        }
        await transaction.commit();
        return {
            ...responseCodes.UPDATE_SUCCESS,
            order,
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateOrderDestinationWarehouseService = async (user, orderId, warehouseId) => {
    try {
        const order = await Order.findOne({
            where: { id: orderId, customer_id: user.id },
        });
        if (!order) {
            return responseCodes.ORDER_NOT_FOUND;
        }

        const allowedStatuses = ['waiting_deposit', 'deposited', 'ordering'];
        if (!allowedStatuses.includes(order.status)) {
            return {
                EC: 1,
                EM: 'Không thể thay đổi kho đích khi đơn hàng đã được xác nhận đặt hàng',
                status: 400,
            };
        }

        const warehouse = await Warehouse.findOne({ where: { id: warehouseId } });
        if (!warehouse) {
            return {
                EC: 1,
                EM: 'Kho đích không tồn tại',
                status: 400,
            };
        }
        if (!warehouse.is_active) {
            return {
                EC: 1,
                EM: `Kho "${warehouse.name}" hiện không hoạt động`,
                status: 400,
            };
        }
        if (warehouse.type !== 'destination') {
            return {
                EC: 1,
                EM: `Kho "${warehouse.name}" không phải là kho đích`,
                status: 400,
            };
        }

        await order.update({ destination_warehouse_id: warehouseId });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({
                    where: { id: orderId },
                    include: [
                        {
                            model: Warehouse,
                            as: 'destinationWarehouse',
                            attributes: ['id', 'name', 'code', 'address'],
                        },
                    ],
                }),
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateOrderSourceWarehouseService = async (user, orderId, warehouseId) => {
    try {
        const order = await Order.findOne({
            where: { id: orderId },
        });
        if (!order) {
            return responseCodes.ORDER_NOT_FOUND;
        }

        const allowedStatuses = ['waiting_deposit', 'deposited', 'ordering'];
        if (!allowedStatuses.includes(order.status)) {
            return {
                EC: 1,
                EM: 'Không thể thay đổi kho nguồn khi đơn hàng đã được xác nhận đặt hàng',
                status: 400,
            };
        }

        const warehouse = await Warehouse.findOne({ where: { id: warehouseId } });
        if (!warehouse) {
            return {
                EC: 1,
                EM: 'Kho nguồn không tồn tại',
                status: 400,
            };
        }
        if (!warehouse.is_active) {
            return {
                EC: 1,
                EM: `Kho "${warehouse.name}" hiện không hoạt động`,
                status: 400,
            };
        }
        if (warehouse.type !== 'source') {
            return {
                EC: 1,
                EM: `Kho "${warehouse.name}" không phải là kho nguồn`,
                status: 400,
            };
        }

        await order.update({ source_warehouse_id: warehouseId }, { user });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({
                    where: { id: orderId },
                    include: [
                        {
                            model: Warehouse,
                            as: 'sourceWarehouse',
                            attributes: ['id', 'name', 'code', 'address'],
                        },
                        {
                            model: Warehouse,
                            as: 'destinationWarehouse',
                            attributes: ['id', 'name', 'code', 'address'],
                        },
                    ],
                }),
            },
        };
    } catch (error) {
        logger.logError('Order service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const confirmOrderPaymentService = async (user, orderId, data) => {
    const transaction = await sequelize.transaction();
    try {
        const whereCondition = data.isCustomerPayment
            ? { id: orderId, customer_id: user.id }
            : { id: orderId };

        const order = await Order.findOne({
            where: whereCondition,
            transaction,
        });

        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        if (data.isCustomerPayment && data.payment_method === 'balance') {
            const customer = await Customer.findOne({
                where: { id: user.id },
                transaction,
            });
            if (parseInt(customer.balance, 10) < parseInt(data.amount, 10)) {
                await transaction.rollback();
                return {
                    EC: 1,
                    EM: 'Số dư ví không đủ để thanh toán',
                    status: 400,
                };
            }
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

        const outstandingAmount = parseInt(order.outstanding_amount, 10) || 0;
        if (paymentAmount > outstandingAmount) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: `Số tiền thanh toán (${paymentAmount}) vượt quá số tiền còn nợ (${outstandingAmount})`,
                status: 400,
            };
        }

        const customer = await Customer.findOne({
            where: { id: order.customer_id },
            transaction,
        });

        const newAmountPaid = (parseInt(order.amount_paid, 10) || 0) + paymentAmount;
        const totalAmount = parseInt(order.total_amount, 10) || 0;
        const newBalance = parseInt(customer.balance, 10) - paymentAmount;

        let newPaymentStatus = 'partial_paid';
        if (newAmountPaid >= totalAmount) {
            newPaymentStatus = 'paid';
        }

        await order.update(
            {
                amount_paid: newAmountPaid,
                payment_status: newPaymentStatus,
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
                customer_id: order.customer_id,
                employee_id: user.id,
                value: paymentAmount,
                balance_after: newBalance,
                type: 'receipt',
                category: 'payment',
                content: data.content || `Thanh toán đơn hàng ${orderId}`,
                status: 'completed',
                order_id: orderId,
                record_date: data.record_date || new Date(),
                payment_method: data.payment_method || 'balance',
                approved_by: user.id,
                approved_at: new Date(),
                notes: data.notes || null,
            },
            { transaction }
        );

        await transaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({ where: { id: orderId } }),
                payment: {
                    amount: paymentAmount,
                    newAmountPaid,
                    newOutstanding: totalAmount - newAmountPaid,
                    payment_status: newPaymentStatus,
                },
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Confirm order payment error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const createOrderRefundService = async (user, orderId, data) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({
            where: { id: orderId },
            transaction,
        });

        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        const refundAmount = parseInt(data.amount, 10);
        if (refundAmount <= 0) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Số tiền hoàn phải lớn hơn 0',
                status: 400,
            };
        }

        const currentRefund = parseInt(order.refund_amount, 10) || 0;
        const totalAmount = parseInt(order.total_amount, 10) || 0;
        const maxRefund = totalAmount - currentRefund;

        if (refundAmount > maxRefund) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: `Số tiền hoàn (${refundAmount}) vượt quá số tiền có thể hoàn (${maxRefund})`,
                status: 400,
            };
        }

        const customer = await Customer.findOne({
            where: { id: order.customer_id },
            transaction,
        });

        const newRefundAmount = currentRefund + refundAmount;
        const newBalance = parseInt(customer.balance, 10) + refundAmount;

        await order.update(
            {
                refund_amount: newRefundAmount,
                refund_status: newRefundAmount >= totalAmount ? 'refunded' : 'pending',
            },
            { transaction, user }
        );

        await customer.update(
            {
                balance: newBalance,
            },
            { transaction }
        );

        await Transaction.create(
            {
                customer_id: order.customer_id,
                employee_id: user.id,
                value: refundAmount,
                balance_after: newBalance,
                type: 'payment',
                category: 'refund',
                content: data.content || `Hoàn tiền đơn hàng ${orderId}: ${data.reason || ''}`,
                status: 'completed',
                order_id: orderId,
                record_date: data.record_date || new Date(),
                payment_method: 'balance',
                approved_by: user.id,
                approved_at: new Date(),
                notes: data.notes || null,
            },
            { transaction }
        );

        await transaction.commit();

        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                order: await Order.findOne({ where: { id: orderId } }),
                refund: {
                    amount: refundAmount,
                    totalRefunded: newRefundAmount,
                    refund_status: newRefundAmount >= totalAmount ? 'refunded' : 'pending',
                },
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Create order refund error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderPaymentHistoryService = async (orderId, user) => {
    try {
        // Nếu là customer, kiểm tra quyền sở hữu đơn hàng
        if (user?.userType === 'customer') {
            const order = await Order.findOne({ where: { id: orderId } });
            if (!order || order.customer_id !== user.id) {
                return responseCodes.FORBIDDEN;
            }
        }

        const transactions = await Transaction.findAll({
            where: {
                order_id: orderId,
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
        logger.logError('Get payment history error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderRefundHistoryService = async (orderId) => {
    try {
        const transactions = await Transaction.findAll({
            where: {
                order_id: orderId,
                type: 'payment',
                category: 'refund',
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
        logger.logError('Get refund history error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const customerDepositOrderService = async (user, orderId, amount = null) => {
    const transaction = await sequelize.transaction();
    try {
        const order = await Order.findOne({
            where: { id: orderId, customer_id: user.id },
            transaction,
        });

        if (!order) {
            await transaction.rollback();
            return responseCodes.ORDER_NOT_FOUND;
        }

        if (order.status !== 'waiting_deposit') {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Đơn hàng không ở trạng thái chờ đặt cọc',
                status: 400,
            };
        }

        const customer = await Customer.findOne({
            where: { id: user.id },
            transaction,
        });

        const minDeposit = Math.ceil(
            (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate
        );

        const depositAmount = amount ? parseInt(amount, 10) : minDeposit;

        if (depositAmount <= 0) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Số tiền đặt cọc phải lớn hơn 0',
                status: 400,
            };
        }

        const customerBalance = parseInt(customer.balance, 10);
        if (customerBalance < depositAmount) {
            await transaction.rollback();
            return {
                EC: 1,
                EM: 'Số dư ví không đủ để đặt cọc',
                status: 400,
            };
        }

        const newBalance = customerBalance - depositAmount;
        await customer.update({ balance: newBalance }, { transaction });

        const newAmountPaid = (parseInt(order.amount_paid, 10) || 0) + depositAmount;
        const updateData = { amount_paid: newAmountPaid };

        if (newAmountPaid >= minDeposit) {
            updateData.status = 'deposited';
        }

        await order.update(updateData, { transaction });

        await Transaction.create(
            {
                customer_id: user.id,
                order_id: orderId,
                value: depositAmount,
                balance_after: newBalance,
                type: TRANSACTION_TYPE.RECEIPT,
                category: TRANSACTION_CATEGORY.PAYMENT,
                content: `Đặt cọc đơn hàng ${orderId}`,
                status: TRANSACTION_STATUS.COMPLETED,
                payment_method: 'balance',
                record_date: new Date(),
                approved_at: new Date(),
            },
            { transaction }
        );

        await transaction.commit();

        const updatedOrder = await Order.findOne({
            where: { id: orderId },
            include: [
                { model: Customer, as: 'customer', attributes: ['id', 'name', 'balance'] },
            ],
        });

        return {
            ...responseCodes.UPDATE_SUCCESS,
            EM: 'Đặt cọc thành công',
            DT: {
                order: updatedOrder,
                depositAmount,
                newBalance,
            },
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Customer deposit order error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getOrderDepositInfoService = async (user, orderId) => {
    try {
        const order = await Order.findOne({
            where: { id: orderId, customer_id: user.id },
        });

        if (!order) {
            return responseCodes.ORDER_NOT_FOUND;
        }

        const customer = await Customer.findOne({
            where: { id: user.id },
        });

        const minDeposit = Math.ceil(
            (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate
        );

        const amountPaid = parseInt(order.amount_paid, 10) || 0;
        const remainingDeposit = Math.max(0, minDeposit - amountPaid);

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                orderId,
                minDeposit,
                amountPaid,
                remainingDeposit,
                depositRate: customer.deposit_rate,
                customerBalance: parseInt(customer.balance, 10),
                canDepositFromBalance: parseInt(customer.balance, 10) >= remainingDeposit,
            },
        };
    } catch (error) {
        logger.logError('Get order deposit info error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createOrderService,
    getAllOrderService,
    getOrderByCustomerIdService,
    getOrderByIdService,
    queryOrderService,
    updateOrderService,
    updateOrderDestinationWarehouseService,
    updateOrderSourceWarehouseService,
    assignContractCodeService,
    approveOrderService,
    assignBOLService,
    cancelOrderService,
    customerCancelOrderService,
    confirmOrderPaymentService,
    createOrderRefundService,
    getOrderPaymentHistoryService,
    customerDepositOrderService,
    getOrderDepositInfoService,
    getOrderRefundHistoryService,
};
