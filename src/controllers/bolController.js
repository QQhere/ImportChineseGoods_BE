const {
    createBOLService,
    searchBOLService,
    undoBOLService,
    getBOLsByStatusService,
    updateBOLService,
    assignCustomerService,
    deleteBOLService,
} = require('../services/bolService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createBOL = async (req, res) => {
    const { bol_code, status, weight } = req.body;

    if (!bol_code || !status) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: bol_code và status');
    }

    const result = await createBOLService(req.body);
    return handleServiceResponse(res, result);
};

const getBOLsByStatus = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getBOLsByStatusService(req.params.status, page, pageSize);

    return handleServiceResponse(res, result);
};

const searchBOL = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await searchBOLService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const updateBOL = async (req, res) => {
    if (req.body?.status === 'cancelled') {
        return badRequestResponse(res, 'Không thể cập nhật status thành cancelled');
    }

    const result = await updateBOLService(req.user, req.params.bol_code, req.body);
    return handleServiceResponse(res, result);
};

const assignCustomer = async (req, res) => {
    const result = await assignCustomerService(req.user, req.params.customer_id, req.body);
    return handleServiceResponse(res, result);
};

const deleteBOL = async (req, res) => {
    const result = await deleteBOLService(req.params.id);
    return handleServiceResponse(res, result);
};

const undoBOL = async (req, res) => {
    const result = await undoBOLService(req.user, req.params.bol_code);
    return handleServiceResponse(res, result);
};

module.exports = {
    createBOL,
    getBOLsByStatus,
    searchBOL,
    updateBOL,
    assignCustomer,
    deleteBOL,
    undoBOL,
};
