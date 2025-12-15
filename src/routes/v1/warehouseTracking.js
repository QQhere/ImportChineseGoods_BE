const express = require('express');
const {
    receiveOrderAtWarehouse,
    transferOrderBetweenWarehouses,
    getOrderWarehouseTracking,
    getOrdersInWarehouse,
} = require('../../controllers/warehouseTrackingController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router(); // /v1/api/warehouse-tracking

// Ghi nhận đơn hàng đã đến kho - cần quyền warehouse_vn.create hoặc warehouse_tq.create
router.post(
    '/receive',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.CREATE, PERMISSIONS.WAREHOUSE_TQ.CREATE]),
    receiveOrderAtWarehouse
);

// Chuyển đơn hàng giữa các kho - cần quyền warehouse_vn.edit hoặc warehouse_tq.edit
router.post(
    '/transfer',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.EDIT, PERMISSIONS.WAREHOUSE_TQ.EDIT]),
    transferOrderBetweenWarehouses
);

// Lấy lịch sử tracking của đơn hàng - cần quyền warehouse_vn.view hoặc warehouse_tq.view
router.get(
    '/order/:orderId',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.VIEW, PERMISSIONS.WAREHOUSE_TQ.VIEW]),
    getOrderWarehouseTracking
);

// Lấy danh sách đơn hàng trong kho - cần quyền warehouse_vn.view hoặc warehouse_tq.view
router.get(
    '/warehouse/:warehouseId/orders',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.VIEW, PERMISSIONS.WAREHOUSE_TQ.VIEW]),
    getOrdersInWarehouse
);

module.exports = router;
