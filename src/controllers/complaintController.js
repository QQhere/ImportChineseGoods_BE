const {
    createComplaintService,
    queryComplaintService,
    confirmProcessService,
    getAllComplaintService,
    getComplaintsByCustomerIdService,
    updateComplaintService,
    deleteComplaintService,
    getComplaintsByOrderIdService,
    getComplaintsByConsignmentIdService,
    getComplaintByIdService,
    completeComplaintService,
} = require('../services/complaintService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createComplaint = async (req, res) => {
    const identifiers = [req.body?.order_id, req.body?.consignment_id];
    const filledFields = identifiers.filter((field) => field);

    if (filledFields.length > 1 || !req.body.type || !req.body.description) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }

    const result = await createComplaintService(req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const getAllComplaint = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllComplaintService(page, pageSize);
    return handleServiceResponse(res, result);
};

const queryComplaint = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await queryComplaintService(req.user, req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const getComplaintsByCustomerId = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getComplaintsByCustomerIdService(req.user.id, page, pageSize);
    return handleServiceResponse(res, result);
};

const updateComplaint = async (req, res) => {
    const result = await updateComplaintService(req.params.id, req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteComplaint = async (req, res) => {
    const result = await deleteComplaintService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const confirmProcess = async (req, res) => {
    const result = await confirmProcessService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

/**
 * Lấy danh sách khiếu nại theo order_id
 * GET /api/complaint/order/:orderId
 */
const getComplaintsByOrderId = async (req, res) => {
    const result = await getComplaintsByOrderIdService(req.params.orderId);
    return handleServiceResponse(res, result);
};

/**
 * Lấy danh sách khiếu nại theo consignment_id
 * GET /api/complaint/consignment/:consignmentId
 */
const getComplaintsByConsignmentId = async (req, res) => {
    const result = await getComplaintsByConsignmentIdService(req.params.consignmentId);
    return handleServiceResponse(res, result);
};

/**
 * Lấy chi tiết khiếu nại theo ID
 * GET /api/complaint/:id
 */
const getComplaintById = async (req, res) => {
    const result = await getComplaintByIdService(req.params.id);
    return handleServiceResponse(res, result);
};

/**
 * Hoàn thành xử lý khiếu nại
 * PATCH /api/complaint/complete/:id
 */
const completeComplaint = async (req, res) => {
    const result = await completeComplaintService(req.user, req.params.id, req.body);
    return handleServiceResponse(res, result);
};

module.exports = {
    createComplaint,
    getAllComplaint,
    getComplaintsByCustomerId,
    updateComplaint,
    deleteComplaint,
    confirmProcess,
    queryComplaint,
    // New controllers
    getComplaintsByOrderId,
    getComplaintsByConsignmentId,
    getComplaintById,
    completeComplaint,
};
