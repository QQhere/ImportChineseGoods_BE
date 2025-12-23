const express = require('express');
const {
    createWarehouse,
    getAllWarehouse,
    getWarehouseById,
    getWarehousesByRegion,
    getWarehousesByType,
    getDestinationWarehouses,
    updateWarehouse,
    deleteWarehouse,
    toggleWarehouseStatus,
} = require('../../controllers/warehouseController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get('/destinations', getDestinationWarehouses);

router.post('/new', checkPermission(PERMISSIONS.WAREHOUSES.CREATE), createWarehouse);
router.patch('/:id', checkPermission(PERMISSIONS.WAREHOUSES.EDIT), updateWarehouse);
router.delete('/:id', checkPermission(PERMISSIONS.WAREHOUSES.DELETE), deleteWarehouse);
router.patch(
    '/:id/toggle-status',
    checkPermission(PERMISSIONS.WAREHOUSES.EDIT),
    toggleWarehouseStatus
);

router.get('/get', checkPermission(PERMISSIONS.WAREHOUSES.VIEW), getAllWarehouse);
router.get('/get/:id', checkPermission(PERMISSIONS.WAREHOUSES.VIEW), getWarehouseById);
router.get('/region/:region', checkPermission(PERMISSIONS.WAREHOUSES.VIEW), getWarehousesByRegion);
router.get('/type/:type', checkPermission(PERMISSIONS.WAREHOUSES.VIEW), getWarehousesByType);

module.exports = router;
