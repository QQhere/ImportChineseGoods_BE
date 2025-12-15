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

const router = express.Router(); // /v1/api

// Thống kê đơn hàng - cần quyền statistics.view
router.get('/order', checkPermission(PERMISSIONS.STATISTICS.VIEW), getOrder);
// Thống kê doanh thu - cần quyền statistics.view
router.get('/revenue', checkPermission(PERMISSIONS.STATISTICS.VIEW), getRevenueStatistics);
// Thống kê lợi nhuận - cần quyền statistics.view
router.get('/profit', checkPermission(PERMISSIONS.STATISTICS.VIEW), getProfitStatistics);
// Thống kê công nợ - cần quyền statistics.view
router.get('/debt', checkPermission(PERMISSIONS.STATISTICS.VIEW), getDebtStatistics);
// Thống kê sổ quỹ - cần quyền statistics.view
router.get('/cashbook', checkPermission(PERMISSIONS.STATISTICS.VIEW), getCashbookStatistics);

module.exports = router;
