require('dotenv').config();

const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: 'mysql',
        logging: false,
    }
);

async function cleanupLegacyColumns() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database\n');

        console.log('='.repeat(60));
        console.log('CLEANUP LEGACY COLUMNS');
        console.log('='.repeat(60));

        // Check if old_type column exists
        const [columns] = await sequelize.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'transactions' AND COLUMN_NAME = 'old_type'`,
            { replacements: [process.env.DB_NAME] }
        );

        if (columns.length > 0) {
            console.log('\n1. Found legacy column: transactions.old_type');

            // Check if there's any data in old_type
            const [data] = await sequelize.query(
                `SELECT old_type, COUNT(*) as count FROM transactions WHERE old_type IS NOT NULL GROUP BY old_type`
            );

            if (data.length > 0) {
                console.log('   Data in old_type column:');
                data.forEach((row) => {
                    console.log(`   - ${row.old_type}: ${row.count} records`);
                });
                console.log('\n   WARNING: Column has data. Skipping removal.');
                console.log('   Please manually verify data before removing.');
            } else {
                console.log('   Column is empty or all NULL. Safe to remove.');
                console.log('\n2. Removing old_type column...');
                await sequelize.query(`ALTER TABLE transactions DROP COLUMN old_type`);
                console.log('   Column removed successfully!');
            }
        } else {
            console.log('\n✓ No legacy old_type column found in transactions table.');
        }

        console.log('\n' + '='.repeat(60));
        console.log('CLEANUP COMPLETED');
        console.log('='.repeat(60));

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

cleanupLegacyColumns();
