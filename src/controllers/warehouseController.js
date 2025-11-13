const {
    createWarehouseService,
    getAllWarehouseService,
    updateWarehouseService,
    deleteWarehouseService,
} = require('../services/warehouseService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createWarehouse = async (req, res) => {
    const { name, address } = req.body;
    if (!name || !address) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: name và address');
    }

    const result = await createWarehouseService(req.body);
    return handleServiceResponse(res, result);
};

const getAllWarehouse = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllWarehouseService(page, pageSize);
    return handleServiceResponse(res, result);
};

const updateWarehouse = async (req, res) => {
    const result = await updateWarehouseService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteWarehouse = async (req, res) => {
    const result = await deleteWarehouseService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createWarehouse,
    getAllWarehouse,
    updateWarehouse,
    deleteWarehouse,
};
