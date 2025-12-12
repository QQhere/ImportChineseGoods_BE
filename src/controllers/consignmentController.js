const {
    createConsignmentService,
    deleteConsignmentService,
    getAllConsignmentService,
    customerCancelConsignmentService,
    getConsignmentByCustomerIdService,
    cancelConsignmentService,
    getConsignmentByIdService,
    queryConsignmentService,
    updateConsignmentService,
    confirmConsignmentPaymentService,
    getConsignmentPaymentHistoryService,
} = require('../services/consignmentService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createConsignment = async (req, res) => {
    // destination_warehouse_id là optional - sẽ lấy từ default_warehouse_id của customer nếu không có
    if (!req.body.bol_code) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: bol_code');
    }

    const result = await createConsignmentService(req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const getAllConsignment = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllConsignmentService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getConsignmentByCustomerId = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getConsignmentByCustomerIdService(req.user.id, page, pageSize);
    return handleServiceResponse(res, result);
};

const getConsignmentById = async (req, res) => {
    const result = await getConsignmentByIdService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const queryConsignment = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await queryConsignmentService(req.user, req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const updateConsignment = async (req, res) => {
    if (
        req.body?.weight < 0 ||
        req.body?.incurred_fee < 0 ||
        req.body.status ||
        req.body?.shipping_discount < 0 ||
        req.body?.shipping_discount > 100
    ) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }

    const result = await updateConsignmentService(req.user, req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const cancelConsignment = async (req, res) => {
    const result = await cancelConsignmentService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const customerCancelConsignment = async (req, res) => {
    const result = await customerCancelConsignmentService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const deleteConsignment = async (req, res) => {
    const result = await deleteConsignmentService(req.params.id);
    return handleServiceResponse(res, result);
};

/**
 * Xác nhận thanh toán đơn ký gửi
 * POST /api/v1/consignment/:id/confirm-payment
 */
const confirmConsignmentPayment = async (req, res) => {
    const { amount, payment_method, record_date, content, notes } = req.body;

    if (!amount || amount <= 0) {
        return badRequestResponse(res, 'Số tiền thanh toán không hợp lệ');
    }

    const result = await confirmConsignmentPaymentService(req.user, req.params.id, {
        amount,
        payment_method,
        record_date,
        content,
        notes,
    });
    return handleServiceResponse(res, result);
};

/**
 * Lấy lịch sử thanh toán đơn ký gửi
 * GET /api/v1/consignment/:id/payment-history
 */
const getConsignmentPaymentHistory = async (req, res) => {
    const result = await getConsignmentPaymentHistoryService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createConsignment,
    getAllConsignment,
    getConsignmentByCustomerId,
    getConsignmentById,
    queryConsignment,
    updateConsignment,
    cancelConsignment,
    customerCancelConsignment,
    deleteConsignment,
    confirmConsignmentPayment,
    getConsignmentPaymentHistory,
};
