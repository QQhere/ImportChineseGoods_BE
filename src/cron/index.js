/**
 * Cron Jobs Registry
 * Import và khởi động tất cả cron jobs tại đây
 */

const { startStorageWarningCron } = require('./storageWarningCron');
const logger = require('../config/logger');

const startAllCronJobs = () => {
    logger.info('=== Starting Cron Jobs ===');

    // Storage Warning - Cập nhật số ngày lưu kho hàng ngày
    startStorageWarningCron();

    // Thêm các cron jobs khác tại đây...

    logger.info('=== All Cron Jobs Started ===');
};

module.exports = {
    startAllCronJobs,
};
