const express = require('express');
const {
    updateAllStorageDays,
    getStorageWarningOrders,
    getStorageStatistics,
    updateOrderStorageDays,
    getWarningThreshold,
} = require('../../controllers/storageWarningController');
const checkRole = require('../../middleware/checkRole');

const router = express.Router();

router.get('/threshold', checkRole('exclude', ['customer']), getWarningThreshold);
router.get('/statistics', checkRole('exclude', ['customer']), getStorageStatistics);
router.get('/orders', checkRole('exclude', ['customer']), getStorageWarningOrders);
router.post(
    '/orders/:orderId/update',
    checkRole('include', ['admin', 'warehouse']),
    updateOrderStorageDays
);
router.post('/update-all', checkRole('include', ['admin']), updateAllStorageDays);

module.exports = router;
