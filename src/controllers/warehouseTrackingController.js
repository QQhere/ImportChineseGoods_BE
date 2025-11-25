const {
    receiveOrderAtWarehouseService,
    transferOrderBetweenWarehousesService,
    getOrderWarehouseTrackingService,
    getOrdersInWarehouseService,
} = require('../services/warehouseTrackingService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const receiveOrderAtWarehouse = async (req, res) => {
    const { order_id, warehouse_id, note } = req.body;
    const employee_id = req.user?.id;

    if (!order_id || !warehouse_id) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: order_id và warehouse_id');
    }

    if (!employee_id) {
        return badRequestResponse(res, 'Không xác định được nhân viên');
    }

    const result = await receiveOrderAtWarehouseService(order_id, warehouse_id, employee_id, note);
    return handleServiceResponse(res, result);
};

const transferOrderBetweenWarehouses = async (req, res) => {
    const { order_id, from_warehouse_id, to_warehouse_id, note } = req.body;
    const employee_id = req.user?.id;

    if (!order_id || !from_warehouse_id || !to_warehouse_id) {
        return badRequestResponse(
            res,
            'Thiếu thông tin bắt buộc: order_id, from_warehouse_id và to_warehouse_id'
        );
    }

    if (!employee_id) {
        return badRequestResponse(res, 'Không xác định được nhân viên');
    }

    const result = await transferOrderBetweenWarehousesService(
        order_id,
        from_warehouse_id,
        to_warehouse_id,
        employee_id,
        note
    );
    return handleServiceResponse(res, result);
};

const getOrderWarehouseTracking = async (req, res) => {
    const { orderId } = req.params;

    if (!orderId) {
        return badRequestResponse(res, 'Thiếu order_id');
    }

    const result = await getOrderWarehouseTrackingService(orderId);
    return handleServiceResponse(res, result);
};

const getOrdersInWarehouse = async (req, res) => {
    const { warehouseId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    if (!warehouseId) {
        return badRequestResponse(res, 'Thiếu warehouse_id');
    }

    const result = await getOrdersInWarehouseService(warehouseId, page, pageSize);
    return handleServiceResponse(res, result);
};

module.exports = {
    receiveOrderAtWarehouse,
    transferOrderBetweenWarehouses,
    getOrderWarehouseTracking,
    getOrdersInWarehouse,
};
