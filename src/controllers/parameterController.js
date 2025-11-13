const {
    createParameterService,
    getAllParametersService,
    getParameterByTypeService,
    updateParameterService,
    deleteParameterService,
} = require('../services/parameterService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createParameter = async (req, res) => {
    const { name, value, type } = req.body;
    if (!name || !value || !type) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: name, value và type');
    }

    const result = await createParameterService(req.body);
    return handleServiceResponse(res, result);
};

const getAllParameter = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllParametersService(page, pageSize);
    return handleServiceResponse(res, result);
};

const updateParameter = async (req, res) => {
    const result = await updateParameterService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteParameter = async (req, res) => {
    const result = await deleteParameterService(req.params.id);
    return handleServiceResponse(res, result);
};

const getParameterByType = async (req, res) => {
    const result = await getParameterByTypeService(req.params.type);
    return handleServiceResponse(res, result);
};

module.exports = {
    createParameter,
    getAllParameter,
    updateParameter,
    deleteParameter,
    getParameterByType,
};
