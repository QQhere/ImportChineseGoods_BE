require('dotenv').config();
const axios = require('axios');
const sequelize = require('../config');
const momoConfig = require('../config/momo');
const momoSignature = require('../utils/momoSignature');
const logger = require('../config/logger');
const {
    TRANSACTION_TYPE,
    TRANSACTION_CATEGORY,
    TRANSACTION_STATUS,
} = require('../constants/enums');

const Customer = sequelize.models.Customer;
const Order = sequelize.models.Order;
const Transaction = sequelize.models.Transaction;
const MomoTransaction = sequelize.models.MomoTransaction;

const createPaymentRequest = async (params) => {
    const { customerId, amount, orderInfo, orderType, orderId = null } = params;

    try {
        if (amount < momoConfig.minAmount || amount > momoConfig.maxAmount) {
            return {
                success: false,
                message: `Số tiền phải từ ${momoConfig.minAmount.toLocaleString()} đến ${momoConfig.maxAmount.toLocaleString()} VNĐ`,
            };
        }

        const momoOrderId = momoSignature.generateOrderId();
        const requestId = momoSignature.generateRequestId();

        const extraData = Buffer.from(
            JSON.stringify({
                customerId,
                orderType,
                orderId,
            })
        ).toString('base64');

        let redirectUrl = momoConfig.redirectUrl;
        if ((orderType === 'order_payment' || orderType === 'order_deposit') && orderId) {
            const separator = redirectUrl.includes('?') ? '&' : '?';
            redirectUrl = `${redirectUrl}${separator}paymentType=${orderType}&orderCode=${orderId}`;
        }

        const requestBody = {
            partnerCode: momoConfig.partnerCode,
            partnerName: 'ImportChineseGoods',
            storeId: 'ICG001',
            requestId,
            amount: parseInt(amount),
            orderId: momoOrderId,
            orderInfo: momoConfig.orderInfoPrefix + orderInfo,
            redirectUrl,
            ipnUrl: momoConfig.ipnUrl,
            lang: 'vi',
            requestType: momoConfig.requestType,
            autoCapture: true,
            extraData,
        };

        requestBody.signature = momoSignature.createPaymentSignature(requestBody);

        const momoTransaction = await MomoTransaction.create({
            customer_id: customerId,
            order_id: orderId,
            momo_order_id: momoOrderId,
            request_id: requestId,
            amount,
            order_info: orderInfo,
            order_type: orderType,
            status: 'pending',
            raw_request: requestBody,
        });

        const response = await axios.post(
            `${momoConfig.endpoint}/v2/gateway/api/create`,
            requestBody,
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 30000,
            }
        );

        await momoTransaction.update({
            result_code: response.data.resultCode,
            message: response.data.message,
            pay_url: response.data.payUrl,
            qr_code_url: response.data.qrCodeUrl,
            deeplink: response.data.deeplink,
            raw_response: response.data,
            status: response.data.resultCode === 0 ? 'processing' : 'failed',
        });

        if (response.data.resultCode === 0) {
            return {
                success: true,
                data: {
                    momoOrderId,
                    requestId,
                    payUrl: response.data.payUrl,
                    qrCodeUrl: response.data.qrCodeUrl,
                    deeplink: response.data.deeplink,
                },
            };
        } else {
            return {
                success: false,
                message: response.data.message || 'Không thể tạo thanh toán Momo',
                resultCode: response.data.resultCode,
            };
        }
    } catch (error) {
        logger.logError('Momo create payment error', error);
        return {
            success: false,
            message: 'Lỗi kết nối đến Momo',
            error: error.message,
        };
    }
};

const handleIpnCallback = async (data) => {
    const dbTransaction = await sequelize.transaction();

    try {
        if (!momoSignature.verifyIpnSignature(data)) {
            logger.logError('Momo IPN invalid signature', { orderId: data.orderId });
            return { success: false, message: 'Invalid signature' };
        }

        const momoTransaction = await MomoTransaction.findOne({
            where: { momo_order_id: data.orderId },
            transaction: dbTransaction,
        });

        if (!momoTransaction) {
            await dbTransaction.rollback();
            return { success: false, message: 'Transaction not found' };
        }

        if (momoTransaction.status === 'completed' || momoTransaction.status === 'failed') {
            await dbTransaction.rollback();
            return { success: true, message: 'Already processed' };
        }

        await momoTransaction.update(
            {
                result_code: data.resultCode,
                message: data.message,
                momo_trans_id: data.transId,
                pay_type: data.payType,
                status: data.resultCode === 0 ? 'completed' : 'failed',
                ipn_received_at: new Date(),
                raw_response: data,
            },
            { transaction: dbTransaction }
        );

        if (data.resultCode === 0) {
            const customer = await Customer.findByPk(momoTransaction.customer_id, {
                transaction: dbTransaction,
            });

            if (!customer) {
                await dbTransaction.rollback();
                return { success: false, message: 'Customer not found' };
            }

            let extraData = {};
            try {
                extraData = JSON.parse(Buffer.from(data.extraData, 'base64').toString());
            } catch (e) {
                logger.logError('Failed to parse extraData', e);
            }

            if (momoTransaction.order_type === 'deposit') {
                const newBalance = parseFloat(customer.balance) + parseFloat(momoTransaction.amount);

                const transaction = await Transaction.create(
                    {
                        customer_id: customer.id,
                        value: momoTransaction.amount,
                        balance_after: newBalance,
                        type: TRANSACTION_TYPE.RECEIPT,
                        category: TRANSACTION_CATEGORY.DEPOSIT,
                        content: `Nạp tiền qua Momo - ${data.transId}`,
                        status: TRANSACTION_STATUS.COMPLETED,
                        payment_method: 'momo',
                        approved_at: new Date(),
                    },
                    { transaction: dbTransaction }
                );

                await customer.update({ balance: newBalance }, { transaction: dbTransaction });

                await momoTransaction.update(
                    { transaction_id: transaction.id },
                    { transaction: dbTransaction }
                );
            } else if (momoTransaction.order_type === 'order_payment') {
                const order = await Order.findByPk(momoTransaction.order_id, {
                    transaction: dbTransaction,
                });

                if (order) {
                    const newAmountPaid =
                        parseFloat(order.amount_paid || 0) + parseFloat(momoTransaction.amount);
                    const totalAmount = parseFloat(order.total_amount || 0);

                    let paymentStatus = 'partial_paid';
                    if (newAmountPaid >= totalAmount) {
                        paymentStatus = 'paid';
                    }

                    const transaction = await Transaction.create(
                        {
                            customer_id: customer.id,
                            value: momoTransaction.amount,
                            balance_after: customer.balance,
                            type: TRANSACTION_TYPE.RECEIPT,
                            category: TRANSACTION_CATEGORY.PAYMENT,
                            content: `Thanh toán đơn hàng ${order.id} qua Momo`,
                            status: TRANSACTION_STATUS.COMPLETED,
                            payment_method: 'momo',
                            order_id: order.id,
                            approved_at: new Date(),
                        },
                        { transaction: dbTransaction }
                    );

                    // Update order
                    await order.update(
                        {
                            amount_paid: newAmountPaid,
                            payment_status: paymentStatus,
                        },
                        { transaction: dbTransaction }
                    );

                    await momoTransaction.update(
                        { transaction_id: transaction.id },
                        { transaction: dbTransaction }
                    );
                }
            } else if (momoTransaction.order_type === 'order_deposit') {
                const order = await Order.findByPk(momoTransaction.order_id, {
                    transaction: dbTransaction,
                });

                if (order) {
                    const minDeposit = Math.ceil(
                        (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate
                    );

                    const newAmountPaid =
                        parseFloat(order.amount_paid || 0) + parseFloat(momoTransaction.amount);

                    const updateData = { amount_paid: newAmountPaid };
                    if (order.status === 'waiting_deposit' && newAmountPaid >= minDeposit) {
                        updateData.status = 'deposited';
                    }

                    const totalAmount = parseFloat(order.total_amount || 0);
                    if (newAmountPaid >= totalAmount) {
                        updateData.payment_status = 'paid';
                    } else if (newAmountPaid > 0) {
                        updateData.payment_status = 'partial_paid';
                    }

                    const transaction = await Transaction.create(
                        {
                            customer_id: customer.id,
                            value: momoTransaction.amount,
                            balance_after: customer.balance,
                            type: TRANSACTION_TYPE.RECEIPT,
                            category: TRANSACTION_CATEGORY.PAYMENT,
                            content: `Đặt cọc đơn hàng ${order.id} qua Momo`,
                            status: TRANSACTION_STATUS.COMPLETED,
                            payment_method: 'momo',
                            order_id: order.id,
                            approved_at: new Date(),
                        },
                        { transaction: dbTransaction }
                    );

                    await order.update(updateData, { transaction: dbTransaction });

                    await momoTransaction.update(
                        { transaction_id: transaction.id },
                        { transaction: dbTransaction }
                    );
                }
            }

            const emailService = require('./emailService');
            emailService
                .sendPaymentSuccessEmail(
                    customer.email,
                    customer.name,
                    momoTransaction.amount,
                    momoTransaction.order_id
                )
                .catch((err) => logger.logError('Failed to send payment email', err));
        }

        await dbTransaction.commit();

        return { success: true, message: 'IPN processed successfully' };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Momo IPN processing error', error);
        return { success: false, message: 'Processing error', error: error.message };
    }
};

const queryTransactionStatus = async (orderId) => {
    try {
        const requestId = momoSignature.generateRequestId();

        const requestBody = {
            partnerCode: momoConfig.partnerCode,
            requestId,
            orderId,
            lang: 'vi',
        };

        requestBody.signature = momoSignature.createQuerySignature(requestBody);

        const response = await axios.post(
            `${momoConfig.endpoint}/v2/gateway/api/query`,
            requestBody,
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 30000,
            }
        );

        return {
            success: true,
            data: response.data,
        };
    } catch (error) {
        logger.logError('Momo query status error', error);
        return {
            success: false,
            message: 'Lỗi truy vấn trạng thái',
            error: error.message,
        };
    }
};

const getCustomerMomoTransactions = async (customerId, options = {}) => {
    try {
        const { page = 1, pageSize = 20, status } = options;

        const where = { customer_id: customerId };
        if (status) {
            where.status = status;
        }

        const transactions = await MomoTransaction.findAndCountAll({
            where,
            order: [['created_at', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            success: true,
            data: transactions,
        };
    } catch (error) {
        logger.logError('Get customer Momo transactions error', error);
        return {
            success: false,
            message: 'Lỗi lấy danh sách giao dịch',
        };
    }
};

module.exports = {
    createPaymentRequest,
    handleIpnCallback,
    queryTransactionStatus,
    getCustomerMomoTransactions,
};
