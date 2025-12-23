const express = require('express');
const {
    receiveOrderAtWarehouse,
    transferOrderBetweenWarehouses,
    getOrderWarehouseTracking,
    getOrdersInWarehouse,
} = require('../../controllers/warehouseTrackingController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.post(
    '/receive',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.CREATE, PERMISSIONS.WAREHOUSE_TQ.CREATE]),
    receiveOrderAtWarehouse
);

router.post(
    '/transfer',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.EDIT, PERMISSIONS.WAREHOUSE_TQ.EDIT]),
    transferOrderBetweenWarehouses
);

router.get(
    '/order/:orderId',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.VIEW, PERMISSIONS.WAREHOUSE_TQ.VIEW]),
    getOrderWarehouseTracking
);

router.get(
    '/warehouse/:warehouseId/orders',
    checkPermission([PERMISSIONS.WAREHOUSE_VN.VIEW, PERMISSIONS.WAREHOUSE_TQ.VIEW]),
    getOrdersInWarehouse
);

module.exports = router;
