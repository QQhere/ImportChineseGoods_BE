const {
    createWarehouseService,
    getAllWarehouseService,
    getWarehouseByIdService,
    getWarehousesByRegionService,
    getWarehousesByTypeService,
    updateWarehouseService,
    deleteWarehouseService,
    toggleWarehouseStatusService,
} = require('../services/warehouseService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createWarehouse = async (req, res) => {
    const { name, code, region, type } = req.body;
    if (!name || !code || !region || !type) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: name, code, region và type');
    }

    // Validate region enum
    if (!['china', 'vietnam'].includes(region)) {
        return badRequestResponse(res, 'region phải là "china" hoặc "vietnam"');
    }

    // Validate type enum
    if (!['source', 'destination'].includes(type)) {
        return badRequestResponse(res, 'type phải là "source" hoặc "destination"');
    }

    const result = await createWarehouseService(req.body);
    return handleServiceResponse(res, result);
};

const getAllWarehouse = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const { is_active, region, type } = req.query;

    const result = await getAllWarehouseService(page, pageSize, { is_active, region, type });
    return handleServiceResponse(res, result);
};

const getWarehouseById = async (req, res) => {
    const result = await getWarehouseByIdService(req.params.id);
    return handleServiceResponse(res, result);
};

const getWarehousesByRegion = async (req, res) => {
    const { region } = req.params;

    // Validate region enum
    if (!['china', 'vietnam'].includes(region)) {
        return badRequestResponse(res, 'region phải là "china" hoặc "vietnam"');
    }

    const result = await getWarehousesByRegionService(region);
    return handleServiceResponse(res, result);
};

const getWarehousesByType = async (req, res) => {
    const { type } = req.params;

    // Validate type enum
    if (!['source', 'destination'].includes(type)) {
        return badRequestResponse(res, 'type phải là "source" hoặc "destination"');
    }

    const result = await getWarehousesByTypeService(type);
    return handleServiceResponse(res, result);
};

// Public endpoint for customers to get destination warehouses
const getDestinationWarehouses = async (req, res) => {
    const result = await getWarehousesByTypeService('destination');
    return handleServiceResponse(res, result);
};

const updateWarehouse = async (req, res) => {
    // Validate region if provided
    if (req.body.region && !['china', 'vietnam'].includes(req.body.region)) {
        return badRequestResponse(res, 'region phải là "china" hoặc "vietnam"');
    }

    // Validate type if provided
    if (req.body.type && !['source', 'destination'].includes(req.body.type)) {
        return badRequestResponse(res, 'type phải là "source" hoặc "destination"');
    }

    const result = await updateWarehouseService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteWarehouse = async (req, res) => {
    const result = await deleteWarehouseService(req.params.id);
    return handleServiceResponse(res, result);
};

const toggleWarehouseStatus = async (req, res) => {
    const result = await toggleWarehouseStatusService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createWarehouse,
    getAllWarehouse,
    getWarehouseById,
    getWarehousesByRegion,
    getWarehousesByType,
    getDestinationWarehouses,
    updateWarehouse,
    deleteWarehouse,
    toggleWarehouseStatus,
};
