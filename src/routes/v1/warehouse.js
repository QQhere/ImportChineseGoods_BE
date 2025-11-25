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
const checkRole = require('../../middleware/checkRole');

const router = express.Router(); // /v1/api/warehouses

// Public route for customers to get destination warehouses (Vietnam)
// This allows customers to select warehouse when creating orders/consignments
router.get('/destinations', getDestinationWarehouses);

// Admin only routes
router.post('/new', checkRole('include', ['admin']), createWarehouse);
router.patch('/:id', checkRole('include', ['admin']), updateWarehouse);
router.delete('/:id', checkRole('include', ['admin']), deleteWarehouse);
router.patch('/:id/toggle-status', checkRole('include', ['admin']), toggleWarehouseStatus);

// Routes accessible by admin and employees
router.get('/get', checkRole('include', ['admin', 'employee']), getAllWarehouse);
router.get('/get/:id', checkRole('include', ['admin', 'employee']), getWarehouseById);
router.get('/region/:region', checkRole('include', ['admin', 'employee']), getWarehousesByRegion);
router.get('/type/:type', checkRole('include', ['admin', 'employee']), getWarehousesByType);

module.exports = router;
