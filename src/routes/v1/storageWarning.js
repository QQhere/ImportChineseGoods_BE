const express = require('express');
const {
    updateAllStorageDays,
    getStorageWarningOrders,
    getStorageStatistics,
    updateOrderStorageDays,
    getWarningThreshold
} = require('../../controllers/storageWarningController');
const checkRole = require('../../middleware/checkRole');

const router = express.Router();

// Lấy số ngày cảnh báo hiện tại
router.get('/threshold', checkRole('exclude', ['customer']), getWarningThreshold);

// Lấy thống kê tổng quan về lưu kho
router.get('/statistics', checkRole('exclude', ['customer']), getStorageStatistics);

// Lấy danh sách đơn hàng có cảnh báo lưu kho
router.get('/orders', checkRole('exclude', ['customer']), getStorageWarningOrders);

// Cập nhật storage_days cho một đơn hàng cụ thể
router.post(
    '/orders/:orderId/update',
    checkRole('include', ['admin', 'warehouse']),
    updateOrderStorageDays
);

// Cập nhật số ngày lưu kho cho tất cả đơn hàng (admin only - hoặc từ cron)
router.post(
    '/update-all',
    checkRole('include', ['admin']),
    updateAllStorageDays
);

module.exports = router;
