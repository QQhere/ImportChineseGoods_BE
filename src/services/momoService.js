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

    const dbTransaction = await sequelize.transaction();

    try {
        if (amount < momoConfig.minAmount || amount > momoConfig.maxAmount) {
            await dbTransaction.rollback();
            return {
                success: false,
                message: `Số tiền phải từ ${momoConfig.minAmount.toLocaleString()} đến ${momoConfig.maxAmount.toLocaleString()} VNĐ`,
            };
        }

        // Lấy thông tin customer
        const customer = await Customer.findByPk(customerId, { transaction: dbTransaction });
        if (!customer) {
            await dbTransaction.rollback();
            return { success: false, message: 'Không tìm thấy khách hàng' };
        }

        // Xác định category dựa trên orderType
        let category = TRANSACTION_CATEGORY.DEPOSIT;
        let content = orderInfo;
        if (orderType === 'order_payment' || orderType === 'order_deposit') {
            category = TRANSACTION_CATEGORY.PAYMENT;
            content = orderType === 'order_deposit'
                ? `Đặt cọc đơn hàng ${orderId} qua MoMo`
                : `Thanh toán đơn hàng ${orderId} qua MoMo`;
        } else {
            content = `Nạp tiền qua MoMo`;
        }

        // Tạo Transaction với status pending
        const transaction = await Transaction.create(
            {
                customer_id: customerId,
                value: amount,
                balance_after: customer.balance, // Chưa thay đổi balance
                type: TRANSACTION_TYPE.RECEIPT,
                category,
                content,
                status: TRANSACTION_STATUS.PENDING,
                payment_method: 'e_wallet',
                order_id: orderId,
            },
            { transaction: dbTransaction }
        );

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

        // Tạo MomoTransaction với transaction_id
        const momoTransaction = await MomoTransaction.create(
            {
                transaction_id: transaction.id,
                momo_order_id: momoOrderId,
                request_id: requestId,
                status: 'pending',
            },
            { transaction: dbTransaction }
        );

        const response = await axios.post(
            `${momoConfig.endpoint}/v2/gateway/api/create`,
            requestBody,
            {
                headers: { 'Content-Type': 'application/json' },
                timeout: 30000,
            }
        );

        await momoTransaction.update(
            {
                result_code: response.data.resultCode,
                message: response.data.message,
                raw_response: response.data,
                status: response.data.resultCode === 0 ? 'processing' : 'failed',
            },
            { transaction: dbTransaction }
        );

        if (response.data.resultCode === 0) {
            await dbTransaction.commit();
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
            // MoMo trả về lỗi, cập nhật transaction thành cancelled
            await transaction.update(
                { status: TRANSACTION_STATUS.CANCELLED },
                { transaction: dbTransaction }
            );
            await dbTransaction.commit();
            return {
                success: false,
                message: response.data.message || 'Không thể tạo thanh toán MoMo',
                resultCode: response.data.resultCode,
            };
        }
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Momo create payment error', error);
        return {
            success: false,
            message: 'Lỗi kết nối đến MoMo',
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
            include: [{ model: Transaction, as: 'transaction' }],
            transaction: dbTransaction,
        });

        if (!momoTransaction) {
            await dbTransaction.rollback();
            return { success: false, message: 'MoMo transaction not found' };
        }

        if (momoTransaction.status === 'completed' || momoTransaction.status === 'failed') {
            await dbTransaction.rollback();
            return { success: true, message: 'Already processed' };
        }

        const transaction = momoTransaction.transaction;
        if (!transaction) {
            await dbTransaction.rollback();
            return { success: false, message: 'Transaction not found' };
        }

        // Cập nhật MomoTransaction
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
            // Thanh toán thành công
            const customer = await Customer.findByPk(transaction.customer_id, {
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

            const orderType = extraData.orderType;
            const amount = parseFloat(transaction.value);

            if (orderType === 'deposit') {
                // Nạp tiền vào ví
                const newBalance = parseFloat(customer.balance) + amount;

                await transaction.update(
                    {
                        balance_after: newBalance,
                        content: `Nạp tiền qua MoMo - ${data.transId}`,
                        status: TRANSACTION_STATUS.COMPLETED,
                        approved_at: new Date(),
                    },
                    { transaction: dbTransaction }
                );

                await customer.update({ balance: newBalance }, { transaction: dbTransaction });

            } else if (orderType === 'order_payment' || orderType === 'order_deposit') {
                // Thanh toán/Đặt cọc đơn hàng
                const order = await Order.findByPk(extraData.orderId, {
                    transaction: dbTransaction,
                });

                if (order) {
                    const newAmountPaid = parseFloat(order.amount_paid || 0) + amount;
                    const totalAmount = parseFloat(order.total_amount || 0);

                    const orderUpdateData = { amount_paid: newAmountPaid };

                    // Cập nhật payment_status
                    if (newAmountPaid >= totalAmount) {
                        orderUpdateData.payment_status = 'paid';
                    } else if (newAmountPaid > 0) {
                        orderUpdateData.payment_status = 'partial_paid';
                    }

                    // Nếu là đặt cọc, kiểm tra đủ tiền cọc chưa
                    if (orderType === 'order_deposit' && order.status === 'waiting_deposit') {
                        const minDeposit = Math.ceil(
                            (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate
                        );
                        if (newAmountPaid >= minDeposit) {
                            orderUpdateData.status = 'deposited';
                        }
                    }

                    await order.update(orderUpdateData, { transaction: dbTransaction });

                    // Cập nhật Transaction
                    await transaction.update(
                        {
                            content: orderType === 'order_deposit'
                                ? `Đặt cọc đơn hàng ${order.id} qua MoMo - ${data.transId}`
                                : `Thanh toán đơn hàng ${order.id} qua MoMo - ${data.transId}`,
                            status: TRANSACTION_STATUS.COMPLETED,
                            approved_at: new Date(),
                        },
                        { transaction: dbTransaction }
                    );
                }
            }

            // Gửi email thông báo thanh toán thành công
            const emailService = require('./emailService');
            emailService
                .sendPaymentSuccessEmail(
                    customer.email,
                    customer.name,
                    amount,
                    transaction.order_id
                )
                .catch((err) => logger.logError('Failed to send payment email', err));
        } else {
            // Thanh toán thất bại - cập nhật Transaction thành cancelled
            await transaction.update(
                { status: TRANSACTION_STATUS.CANCELLED },
                { transaction: dbTransaction }
            );
        }

        await dbTransaction.commit();

        return { success: true, message: 'IPN processed successfully' };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Momo IPN processing error', error);
        return { success: false, message: 'Processing error', error: error.message };
    }
};

const handleCallbackUpdate = async (momoOrderId, data) => {
    const dbTransaction = await sequelize.transaction();

    try {
        const momoTransaction = await MomoTransaction.findOne({
            where: { momo_order_id: momoOrderId },
            include: [{ model: Transaction, as: 'transaction' }],
            transaction: dbTransaction,
        });

        if (!momoTransaction) {
            await dbTransaction.rollback();
            return { success: false, message: 'MoMo transaction not found' };
        }

        // Nếu đã xử lý rồi thì bỏ qua
        if (momoTransaction.status === 'completed' || momoTransaction.status === 'failed') {
            await dbTransaction.rollback();
            return { success: true, message: 'Already processed' };
        }

        const transaction = momoTransaction.transaction;
        if (!transaction) {
            await dbTransaction.rollback();
            return { success: false, message: 'Transaction not found' };
        }

        // Cập nhật MomoTransaction
        await momoTransaction.update(
            {
                result_code: data.resultCode,
                message: data.message,
                momo_trans_id: data.transId,
                status: data.resultCode === 0 ? 'completed' : 'failed',
            },
            { transaction: dbTransaction }
        );

        if (data.resultCode === 0) {
            // Thanh toán thành công
            const customer = await Customer.findByPk(transaction.customer_id, {
                transaction: dbTransaction,
            });

            if (!customer) {
                await dbTransaction.rollback();
                return { success: false, message: 'Customer not found' };
            }

            const amount = parseFloat(transaction.value);
            const category = transaction.category;

            if (category === TRANSACTION_CATEGORY.DEPOSIT) {
                // Nạp tiền vào ví
                const newBalance = parseFloat(customer.balance) + amount;

                await transaction.update(
                    {
                        balance_after: newBalance,
                        content: `Nạp tiền qua MoMo - ${data.transId}`,
                        status: TRANSACTION_STATUS.COMPLETED,
                        approved_at: new Date(),
                    },
                    { transaction: dbTransaction }
                );

                await customer.update({ balance: newBalance }, { transaction: dbTransaction });

            } else if (category === TRANSACTION_CATEGORY.PAYMENT && transaction.order_id) {
                // Thanh toán/Đặt cọc đơn hàng
                const order = await Order.findByPk(transaction.order_id, {
                    transaction: dbTransaction,
                });

                if (order) {
                    const newAmountPaid = parseFloat(order.amount_paid || 0) + amount;
                    const totalAmount = parseFloat(order.total_amount || 0);

                    const orderUpdateData = { amount_paid: newAmountPaid };

                    if (newAmountPaid >= totalAmount) {
                        orderUpdateData.payment_status = 'paid';
                    } else if (newAmountPaid > 0) {
                        orderUpdateData.payment_status = 'partial_paid';
                    }

                    // Nếu đơn hàng đang chờ đặt cọc
                    if (order.status === 'waiting_deposit') {
                        const minDeposit = Math.ceil(
                            (customer.deposit_rate / 100) * order.commodity_money * order.applicable_rate
                        );
                        if (newAmountPaid >= minDeposit) {
                            orderUpdateData.status = 'deposited';
                        }
                    }

                    await order.update(orderUpdateData, { transaction: dbTransaction });

                    await transaction.update(
                        {
                            content: `Thanh toán đơn hàng ${order.id} qua MoMo - ${data.transId}`,
                            status: TRANSACTION_STATUS.COMPLETED,
                            approved_at: new Date(),
                        },
                        { transaction: dbTransaction }
                    );
                }
            }

            // Gửi email thông báo
            const emailService = require('./emailService');
            emailService
                .sendPaymentSuccessEmail(
                    customer.email,
                    customer.name,
                    amount,
                    transaction.order_id
                )
                .catch((err) => logger.logError('Failed to send payment email', err));
        } else {
            // Thanh toán thất bại
            await transaction.update(
                { status: TRANSACTION_STATUS.CANCELLED },
                { transaction: dbTransaction }
            );
        }

        await dbTransaction.commit();
        return { success: true, message: 'Callback processed successfully' };
    } catch (error) {
        await dbTransaction.rollback();
        logger.logError('Momo callback update error', error);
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

        const momoWhere = {};
        if (status) {
            momoWhere.status = status;
        }

        const transactions = await MomoTransaction.findAndCountAll({
            where: momoWhere,
            include: [
                {
                    model: Transaction,
                    as: 'transaction',
                    where: { customer_id: customerId },
                    required: true,
                },
            ],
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
    handleCallbackUpdate,
    queryTransactionStatus,
    getCustomerMomoTransactions,
};
