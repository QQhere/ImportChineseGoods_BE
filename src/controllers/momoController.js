const momoService = require('../services/momoService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');
const logger = require('../config/logger');
const crypto = require('crypto');

// Generate unique error ID for tracking without exposing sensitive info
const generateErrorId = () => crypto.randomBytes(8).toString('hex');

const createPayment = async (req, res) => {
    try {
        const { amount, orderInfo, orderType, orderId } = req.body;

        if (!amount || !orderType) {
            return badRequestResponse(res, 'Thiếu thông tin thanh toán');
        }

        if (!['deposit', 'order_payment', 'order_deposit'].includes(orderType)) {
            return badRequestResponse(res, 'Loại giao dịch không hợp lệ');
        }

        if ((orderType === 'order_payment' || orderType === 'order_deposit') && !orderId) {
            return badRequestResponse(res, 'Thiếu mã đơn hàng');
        }

        let defaultOrderInfo = 'Nạp tiền vào tài khoản';
        if (orderType === 'order_payment') {
            defaultOrderInfo = `Thanh toán đơn hàng ${orderId}`;
        } else if (orderType === 'order_deposit') {
            defaultOrderInfo = `Đặt cọc đơn hàng ${orderId}`;
        }

        const result = await momoService.createPaymentRequest({
            customerId: req.user.id,
            amount: parseInt(amount),
            orderInfo: orderInfo || defaultOrderInfo,
            orderType,
            orderId,
        });

        if (result.success) {
            return res.status(200).json({
                EC: 0,
                EM: 'Tạo thanh toán thành công',
                DT: result.data,
            });
        } else {
            return res.status(400).json({
                EC: -1,
                EM: result.message,
                DT: null,
            });
        }
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Create Momo payment error [${errorId}]`, error, {
            customerId: req.user?.id,
            orderType: req.body?.orderType,
        });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi tạo thanh toán. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

const handleIpn = async (req, res) => {
    try {
        // Log IPN for debugging in development only, exclude sensitive data in production
        if (process.env.NODE_ENV === 'development') {
            logger.debug('Momo IPN received', { orderId: req.body?.orderId, resultCode: req.body?.resultCode });
        }
        logger.logTransaction('Momo IPN received', req.body?.orderId, { resultCode: req.body?.resultCode });

        const result = await momoService.handleIpnCallback(req.body);
        if (result.success) {
            return res.status(204).send();
        } else {
            logger.warn(`IPN processing failed for order ${req.body?.orderId}`, { reason: result.message });
            return res.status(204).send();
        }
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Momo IPN error [${errorId}]`, error, { orderId: req.body?.orderId });
        return res.status(204).send();
    }
};

const handleCallback = async (req, res) => {
    try {
        const { orderId, resultCode, message, amount, transId, extraData } = req.query;
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

        // Parse extraData để lấy paymentType và orderCode
        let paymentType = '';
        let orderCode = '';
        if (extraData) {
            try {
                const extra = JSON.parse(Buffer.from(extraData, 'base64').toString());
                paymentType = extra.orderType || '';
                orderCode = extra.orderId || '';
            } catch (e) {
                logger.warn('Failed to parse extraData', { error: e.message });
            }
        }

        // Xử lý cập nhật trạng thái từ callback
        if (resultCode === '0') {
            try {
                await momoService.handleCallbackUpdate(orderId, {
                    resultCode: parseInt(resultCode),
                    transId,
                    amount: parseInt(amount),
                    message,
                });
            } catch (updateError) {
                logger.warn(`Callback update failed for ${orderId}`, { error: updateError.message });
            }
        }

        // Build redirect URL với đầy đủ params
        let redirectUrl = `${frontendUrl}/customer/payment-result?resultCode=${resultCode}&orderId=${orderId}`;
        if (amount) redirectUrl += `&amount=${amount}`;
        if (transId) redirectUrl += `&transId=${transId}`;
        if (message) redirectUrl += `&message=${encodeURIComponent(message)}`;
        if (paymentType) redirectUrl += `&paymentType=${paymentType}`;
        if (orderCode) redirectUrl += `&orderCode=${orderCode}`;

        return res.redirect(redirectUrl);
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Momo callback error [${errorId}]`, error, { orderId: req.query?.orderId });
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        return res.redirect(`${frontendUrl}/customer/payment-result?status=error`);
    }
};

const confirmPayment = async (req, res) => {
    try {
        const { orderId, resultCode, transId, amount, message } = req.body;

        if (!orderId) {
            return badRequestResponse(res, 'Thiếu mã giao dịch');
        }

        // Chỉ xử lý nếu resultCode = 0 (thành công)
        if (resultCode !== 0 && resultCode !== '0') {
            return res.status(200).json({
                EC: 0,
                EM: 'Giao dịch không thành công',
                DT: { status: 'failed' },
            });
        }

        const result = await momoService.handleCallbackUpdate(orderId, {
            resultCode: parseInt(resultCode),
            transId,
            amount: parseInt(amount),
            message,
        });

        if (result.success) {
            return res.status(200).json({
                EC: 0,
                EM: 'Xác nhận thanh toán thành công',
                DT: { status: 'completed' },
            });
        } else {
            return res.status(200).json({
                EC: 0,
                EM: result.message,
                DT: { status: result.message === 'Already processed' ? 'completed' : 'pending' },
            });
        }
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Confirm Momo payment error [${errorId}]`, error, { orderId: req.body?.orderId });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi xác nhận thanh toán. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

const checkStatus = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!orderId) {
            return badRequestResponse(res, 'Thiếu mã đơn hàng');
        }

        const result = await momoService.queryTransactionStatus(orderId);

        if (result.success) {
            return res.status(200).json({
                EC: 0,
                EM: 'Lấy trạng thái thành công',
                DT: result.data,
            });
        } else {
            return res.status(400).json({
                EC: -1,
                EM: result.message,
                DT: null,
            });
        }
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Check Momo status error [${errorId}]`, error, { orderId: req.params?.orderId });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi kiểm tra trạng thái. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

const getMyTransactions = async (req, res) => {
    try {
        const { page, pageSize, status } = req.query;

        const result = await momoService.getCustomerMomoTransactions(req.user.id, {
            page: parseInt(page) || 1,
            pageSize: parseInt(pageSize) || 20,
            status,
        });

        if (result.success) {
            return res.status(200).json({
                EC: 0,
                EM: 'Lấy danh sách thành công',
                DT: result.data,
            });
        } else {
            return res.status(400).json({
                EC: -1,
                EM: result.message,
                DT: null,
            });
        }
    } catch (error) {
        const errorId = generateErrorId();
        logger.logError(`Get Momo transactions error [${errorId}]`, error, { customerId: req.user?.id });
        return res.status(500).json({
            EC: -1,
            EM: `Lỗi lấy danh sách giao dịch. Mã lỗi: ${errorId}`,
            DT: null,
        });
    }
};

module.exports = {
    createPayment,
    handleIpn,
    handleCallback,
    confirmPayment,
    checkStatus,
    getMyTransactions,
};
