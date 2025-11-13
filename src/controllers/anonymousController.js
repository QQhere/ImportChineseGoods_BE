const {
    createAnonymousService,
    getAllAnonymousService,
    updateAnonymousService,
    deleteAnonymousService,
} = require('../services/anonymousService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createAnonymous = async (req, res) => {
    const { status, weight } = req.body;
    if (!status || weight < 0) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }

    const result = await createAnonymousService(req.user, req.body);
    return handleServiceResponse(res, result);
};

const getAllAnonymous = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllAnonymousService(page, pageSize);
    return handleServiceResponse(res, result);
};

const updateAnonymous = async (req, res) => {
    const result = await updateAnonymousService(req.user, req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteAnonymous = async (req, res) => {
    const result = await deleteAnonymousService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createAnonymous,
    getAllAnonymous,
    updateAnonymous,
    deleteAnonymous,
};
