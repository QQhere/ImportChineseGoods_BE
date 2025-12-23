const {
    updateStorageDaysService,
    getStorageWarningOrdersService,
    getStorageStatisticsService,
    updateOrderStorageDaysService,
    getStorageWarningDays,
} = require('../services/storageWarningService');
const { handleServiceResponse } = require('../utils/responseWrapper');

const updateAllStorageDays = async (req, res) => {
    const result = await updateStorageDaysService();
    return handleServiceResponse(res, result);
};

const getStorageWarningOrders = async (req, res) => {
    const result = await getStorageWarningOrdersService(req.query);
    return handleServiceResponse(res, result);
};

const getStorageStatistics = async (req, res) => {
    const result = await getStorageStatisticsService();
    return handleServiceResponse(res, result);
};

const updateOrderStorageDays = async (req, res) => {
    const { orderId } = req.params;
    const result = await updateOrderStorageDaysService(orderId);
    return handleServiceResponse(res, result);
};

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
