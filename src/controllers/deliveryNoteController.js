const {
    createDeliveryNoteService,
    getAllDeliveryNoteService,
    getDeliveryNoteByIdService,
    queryDeliveryNoteService,
    updateDeliveryNoteService,
    cancelDeliveryNoteService,
    exportDeliveryNoteService,
    payDeliveryNoteService,
} = require('../services/deliveryNoteService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createDeliveryNote = async (req, res) => {
    const types = ['consignment', 'order'];
    if (
        !req.body.orders ||
        req.body.orders.lenghth === 0 ||
        !req.body.customer ||
        !types.includes(req.body.type)
    ) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }
    const result = await createDeliveryNoteService(req.user, req.body);
    return handleServiceResponse(res, result);
};

const getAllDeliveryNote = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllDeliveryNoteService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getDeliveryNoteById = async (req, res) => {
    const result = await getDeliveryNoteByIdService(req.params.id);
    return handleServiceResponse(res, result);
};

const queryDeliveryNote = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await queryDeliveryNoteService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const updateDeliveryNote = async (req, res) => {
    if (req.body?.incurred_fee < 0 || req.body.status || req.body.contract_code) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }
    const result = await updateDeliveryNoteService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const cancelDeliveryNote = async (req, res) => {
    const result = await cancelDeliveryNoteService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const exportDeliveryNote = async (req, res) => {
    const result = await exportDeliveryNoteService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const payDeliveryNote = async (req, res) => {
    const result = await payDeliveryNoteService(req.user, req.params.id, req.body);
    return handleServiceResponse(res, result);
};

module.exports = {
    createDeliveryNote,
    getAllDeliveryNote,
    getDeliveryNoteById,
    queryDeliveryNote,
    updateDeliveryNote,
    cancelDeliveryNote,
    exportDeliveryNote,
    payDeliveryNote,
};
