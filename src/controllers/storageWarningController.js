const {
    updateStorageDaysService,
    getStorageWarningOrdersService,
    getStorageStatisticsService,
    updateOrderStorageDaysService,
    getStorageWarningDays,
} = require('../services/storageWarningService');
const { handleServiceResponse } = require('../utils/responseWrapper');

/**
 * Cập nhật số ngày lưu kho cho tất cả đơn hàng (chạy thủ công hoặc từ cron)
 * POST /api/v1/storage-warning/update-all
 */
const updateAllStorageDays = async (req, res) => {
    const result = await updateStorageDaysService();
    return handleServiceResponse(res, result);
};

/**
 * Lấy danh sách đơn hàng có cảnh báo lưu kho
 * GET /api/v1/storage-warning/orders
 */
const getStorageWarningOrders = async (req, res) => {
    const result = await getStorageWarningOrdersService(req.query);
    return handleServiceResponse(res, result);
};

/**
 * Lấy thống kê tổng quan về lưu kho
 * GET /api/v1/storage-warning/statistics
 */
const getStorageStatistics = async (req, res) => {
    const result = await getStorageStatisticsService();
    return handleServiceResponse(res, result);
};

/**
 * Cập nhật storage_days cho một đơn hàng cụ thể
 * POST /api/v1/storage-warning/orders/:orderId/update
 */
const updateOrderStorageDays = async (req, res) => {
    const { orderId } = req.params;
    const result = await updateOrderStorageDaysService(orderId);
    return handleServiceResponse(res, result);
};

/**
 * Lấy số ngày cảnh báo hiện tại từ parameters
 * GET /api/v1/storage-warning/threshold
 */
const getWarningThreshold = async (req, res) => {
    const days = await getStorageWarningDays();
    return res.status(200).json({
        EC: 0,
        EM: 'Success',
        DT: {
            storage_warning_days: days,
        },
    });
};

module.exports = {
    updateAllStorageDays,
    getStorageWarningOrders,
    getStorageStatistics,
    updateOrderStorageDays,
    getWarningThreshold,
};
