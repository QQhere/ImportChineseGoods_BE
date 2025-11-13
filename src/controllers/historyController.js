const {
    createHistoryService,
    getHistoryByOrderIdService,
    getHistoryByConsignmentIdService,
    getHistoryByDeliveryIdService,
    getHistoryByComplaintIdService,
    updateHistoryService,
    deleteHistoryService,
} = require('../services/historyService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createHistory = async (req, res) => {
    if (!req.body.status) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: status');
    }
    const data = {
        order_id: req.body?.order_id,
        consignment_id: req.body?.consignment_id,
        delivery_id: req.body?.delivery_id,
        complaint_id: req.body?.complaint_id,
        status: req.body.status,
    };
    const identifiers = [data.order_id, data.consignment_id, data.delivery_id, data.complaint_id];
    const filledFields = identifiers.filter(
        (field) => field !== null && field !== undefined
    ).length;

    if (filledFields !== 1) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }

    const result = await createHistoryService(req.user, data);
    return handleServiceResponse(res, result);
};

const getHistoryByOrderId = async (req, res) => {
    const result = await getHistoryByOrderIdService(req.params.order_id);
    return handleServiceResponse(res, result);
};

const getHistoryByConsignmentId = async (req, res) => {
    const result = await getHistoryByConsignmentIdService(req.params.consignment_id);
    return handleServiceResponse(res, result);
};

const getHistoryByDeliveryId = async (req, res) => {
    const result = await getHistoryByDeliveryIdService(req.params.delivery_id);
    return handleServiceResponse(res, result);
};

const getHistoryByComplaintId = async (req, res) => {
    const result = await getHistoryByComplaintIdService(req.params.complaint_id);
    return handleServiceResponse(res, result);
};

const updateHistory = async (req, res) => {
    const result = await updateHistoryService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteHistory = async (req, res) => {
    const result = await deleteHistoryService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createHistory,
    getHistoryByOrderId,
    getHistoryByConsignmentId,
    getHistoryByDeliveryId,
    getHistoryByComplaintId,
    updateHistory,
    deleteHistory,
};
