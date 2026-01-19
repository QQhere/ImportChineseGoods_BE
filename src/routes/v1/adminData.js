const express = require('express');
const {
    getOverviewData,
    getAllCustomerData,
    getAllEmployeeData,
    getCustomer,
    getOrderByCustomer,
    getChartData,
} = require('../../controllers/adminDataController');
const checkRole = require('../../middleware/checkRole');

const router = express.Router();

router.get('/overview', checkRole('exclude', ['customer']), getOverviewData);
router.get('/customers', checkRole('exclude', ['customer']), getAllCustomerData);
router.get('/employees', checkRole('exclude', ['customer']), getAllEmployeeData);
router.get('/getCustomer', checkRole('exclude', ['customer']), getCustomer);
router.get('/getOrderByCustomer', checkRole('exclude', ['customer']), getOrderByCustomer);
router.get('/chart-data', checkRole('include', ['admin', 'accountant']), getChartData);

module.exports = router;
