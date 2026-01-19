/**
 * Database Migrations
 * Định nghĩa các migration cần chạy để đảm bảo database khớp với models
 */

const { PAYMENT_METHOD_VALUES, TRANSACTION_STATUS_VALUES } = require('../constants/enums');

/**
 * Danh sách migrations
 * Mỗi migration có:
 * - id: unique identifier (dùng để track đã chạy chưa)
 * - name: tên mô tả
 * - check: function kiểm tra xem migration có cần chạy không
 * - up: function thực hiện migration
 */
const migrations = [
    {
        id: 'remove_old_type_column',
        name: 'Remove legacy old_type column from transactions',
        check: async (sequelize) => {
            const [columns] = await sequelize.query(
                `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'old_type'`,
                { replacements: [process.env.DB_NAME] }
            );
            return columns.length > 0;
        },
        up: async (sequelize) => {
            const [data] = await sequelize.query(
                `SELECT COUNT(*) as count FROM transactions WHERE old_type IS NOT NULL`
            );
            if (data[0].count > 0) {
                return false; // Skip if column has data
            }
            await sequelize.query(`ALTER TABLE transactions DROP COLUMN old_type`);
            return true;
        },
    },
    {
        id: 'migrate_payment_method_enum',
        name: 'Migrate payment_method to new ENUM values',
        check: async (sequelize) => {
            const [columns] = await sequelize.query(
                `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'payment_method'`,
                { replacements: [process.env.DB_NAME] }
            );
            if (columns.length === 0) return false;

            const columnType = columns[0].COLUMN_TYPE;
            // Check if old values exist (momo, vnpay, cash)
            return (
                columnType.includes('momo') ||
                columnType.includes('vnpay') ||
                columnType.includes('cash')
            );
        },
        up: async (sequelize) => {
            // Step 1: Change to VARCHAR temporarily
            await sequelize.query(
                `ALTER TABLE transactions MODIFY COLUMN payment_method VARCHAR(50) NULL`
            );

            // Step 2: Migrate old values
            const migrations = [
                { from: 'cash', to: 'e_wallet' },
                { from: 'momo', to: 'e_wallet' },
                { from: 'vnpay', to: 'e_wallet' },
                { from: 'other', to: 'e_wallet' },
            ];

            for (const { from, to } of migrations) {
                await sequelize.query(
                    `UPDATE transactions SET payment_method = ? WHERE payment_method = ?`,
                    { replacements: [to, from] }
                );
            }

            // Step 3: Convert to new ENUM
            const enumValues = PAYMENT_METHOD_VALUES.map((v) => `'${v}'`).join(', ');
            await sequelize.query(
                `ALTER TABLE transactions MODIFY COLUMN payment_method ENUM(${enumValues}) NULL`
            );

            return true;
        },
    },
    {
        id: 'add_pending_to_transaction_status',
        name: 'Add pending status to transaction status ENUM',
        check: async (sequelize) => {
            const [columns] = await sequelize.query(
                `SELECT COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'status'`,
                { replacements: [process.env.DB_NAME] }
            );
            if (columns.length === 0) return false;

            const columnType = columns[0].COLUMN_TYPE;
            // Check if 'pending' is NOT in the enum
            return !columnType.includes("'pending'");
        },
        up: async (sequelize) => {
            const enumValues = TRANSACTION_STATUS_VALUES.map((v) => `'${v}'`).join(', ');
            await sequelize.query(
                `ALTER TABLE transactions MODIFY COLUMN status ENUM(${enumValues}) NOT NULL`
            );
            return true;
        },
    },
];

module.exports = migrations;
