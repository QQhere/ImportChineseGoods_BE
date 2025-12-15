/**
 * Cron Job: Cập nhật số ngày lưu kho cho tất cả đơn hàng
 * Chạy hàng ngày lúc 00:05 AM
 */

const cron = require('node-cron');
const { updateStorageDaysService } = require('../services/storageWarningService');
const logger = require('../config/logger');

// Chạy lúc 00:05 mỗi ngày
const CRON_SCHEDULE = '5 0 * * *';

const startStorageWarningCron = () => {
    cron.schedule(
        CRON_SCHEDULE,
        async () => {
            logger.info('=== Storage Warning Cron Job Started ===');

            try {
                const result = await updateStorageDaysService();

                if (result.EC === 0) {
                    logger.info('Storage Warning Cron Job completed successfully', result.DT);
                } else {
                    logger.error('Storage Warning Cron Job failed', result);
                }
            } catch (error) {
                logger.logError('Storage Warning Cron Job error', error);
            }

            logger.info('=== Storage Warning Cron Job Finished ===');
        },
        {
            scheduled: true,
            timezone: 'Asia/Ho_Chi_Minh',
        }
    );

    logger.info(`Storage Warning Cron Job scheduled: ${CRON_SCHEDULE} (Asia/Ho_Chi_Minh)`);
};

module.exports = {
    startStorageWarningCron,
};
