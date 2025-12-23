const express = require('express');
const {
    getOrder,
    getRevenueStatistics,
    getProfitStatistics,
    getDebtStatistics,
    getCashbookStatistics,
} = require('../../controllers/statisticsController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get('/order', checkPermission(PERMISSIONS.STATISTICS.VIEW), getOrder);
router.get('/revenue', checkPermission(PERMISSIONS.STATISTICS.VIEW), getRevenueStatistics);
router.get('/profit', checkPermission(PERMISSIONS.STATISTICS.VIEW), getProfitStatistics);
router.get('/debt', checkPermission(PERMISSIONS.STATISTICS.VIEW), getDebtStatistics);
router.get('/cashbook', checkPermission(PERMISSIONS.STATISTICS.VIEW), getCashbookStatistics);

module.exports = router;
