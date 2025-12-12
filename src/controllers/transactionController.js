const {
    withdrawTransactionService,
    queryTransactionService,
    createTransactionService,
    depositTransactionService,
    getTransactionsByStatusService,
    approveTransactionService,
    cancelTransactionService,
    getAllTransactionsService,
    getTransactionByCustomerIdService,
    updateRecordDateService,
    getRevenueReportService,
} = require('../services/transactionService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const withdrawTransaction = async (req, res) => {
    if (req.body.value < 0) {
        return badRequestResponse(res, 'Giá trị không hợp lệ');
    }
    const result = await withdrawTransactionService(req.user, req.body);
    return handleServiceResponse(res, result);
};

const createTransaction = async (req, res) => {
    const { customer_id, value, category, content } = req.body;

    // Chỉ cho phép nhân viên tạo giao dịch nạp/rút tiền
    const validCategories = ['withdraw', 'deposit'];

    if (!customer_id || !value || !validCategories.includes(category) || value < 0) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }

    const result = await createTransactionService(req.user, req.body);
    return handleServiceResponse(res, result);
};

const depositTransaction = async (req, res) => {
    if (req.body.value < 0) {
        return badRequestResponse(res, 'Giá trị không hợp lệ');
    }
    req.body.order_id = req.params.orderId;
    const result = await depositTransactionService(req.user, req.body);
    return handleServiceResponse(res, result);
};

const getTransactionsByStatus = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getTransactionsByStatusService(req.params.status, page, pageSize);
    return handleServiceResponse(res, result);
};

const approveTransaction = async (req, res) => {
    const result = await approveTransactionService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const cancelTransaction = async (req, res) => {
    const result = await cancelTransactionService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const getAllTransation = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllTransactionsService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getTransactionByCustomerId = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getTransactionByCustomerIdService(req.params.customerId, page, pageSize);
    return handleServiceResponse(res, result);
};

const queryTransaction = async (req, res) => {
    const result = await queryTransactionService(req.user, req.query);
    return handleServiceResponse(res, result);
};

/**
 * Cập nhật ngày ghi nhận doanh thu
 * PUT /api/v1/transaction/:id/record-date
 */
const updateRecordDate = async (req, res) => {
    const { recordDate } = req.body;
    if (!recordDate) {
        return badRequestResponse(res, 'Ngày ghi nhận doanh thu không hợp lệ');
    }
    const result = await updateRecordDateService(req.user, req.params.id, recordDate);
    return handleServiceResponse(res, result);
};

/**
 * Lấy báo cáo doanh thu
 * GET /api/v1/transaction/revenue-report
 */
const getRevenueReport = async (req, res) => {
    const result = await getRevenueReportService(req.query);
    return handleServiceResponse(res, result);
};

module.exports = {
    withdrawTransaction,
    createTransaction,
    getTransactionsByStatus,
    depositTransaction,
    approveTransaction,
    cancelTransaction,
    getAllTransation,
    getTransactionByCustomerId,
    queryTransaction,
    updateRecordDate,
    getRevenueReport,
};
