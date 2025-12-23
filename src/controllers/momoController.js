const momoService = require('../services/momoService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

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
        console.error('Create Momo payment error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi tạo thanh toán',
            DT: null,
        });
    }
};

const handleIpn = async (req, res) => {
    try {
        console.log('Momo IPN received:', req.body);
        const result = await momoService.handleIpnCallback(req.body);
        if (result.success) {
            return res.status(204).send();
        } else {
            console.error('IPN processing error:', result.message);
            return res.status(204).send();
        }
    } catch (error) {
        console.error('Momo IPN error:', error);
        return res.status(204).send();
    }
};

const handleCallback = async (req, res) => {
    try {
        const { orderId, resultCode, message } = req.query;
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        if (resultCode === '0') {
            return res.redirect(`${frontendUrl}/payment/result?status=success&orderId=${orderId}`);
        } else {
            return res.redirect(
                `${frontendUrl}/payment/result?status=failed&orderId=${orderId}&message=${encodeURIComponent(message || 'Thanh toán thất bại')}`
            );
        }
    } catch (error) {
        console.error('Momo callback error:', error);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        return res.redirect(`${frontendUrl}/payment/result?status=error`);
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
        console.error('Check Momo status error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi kiểm tra trạng thái',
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
        console.error('Get Momo transactions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi lấy danh sách giao dịch',
            DT: null,
        });
    }
};

module.exports = {
    createPayment,
    handleIpn,
    handleCallback,
    checkStatus,
    getMyTransactions,
};
