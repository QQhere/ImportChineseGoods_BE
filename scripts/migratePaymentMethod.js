require('dotenv').config();

const { Sequelize } = require('sequelize');
const { PAYMENT_METHOD_VALUES } = require('../src/constants/enums');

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

async function migratePaymentMethod() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database');

        console.log('\n1. Changing payment_method column from ENUM to VARCHAR (temporary)...');
        await sequelize.query(
            `ALTER TABLE transactions MODIFY COLUMN payment_method VARCHAR(50) NULL`
        );
        console.log('   Column type changed to VARCHAR successfully');

        console.log('\n2. Migrating old values...');
        console.log('   Note: balance will be kept as-is');
        const migrations = [
            { from: 'cash', to: 'e_wallet' },
            { from: 'momo', to: 'e_wallet' },
            { from: 'vnpay', to: 'e_wallet' },
            { from: 'other', to: 'e_wallet' },
        ];

        for (const { from, to } of migrations) {
            const [results] = await sequelize.query(
                `UPDATE transactions SET payment_method = ? WHERE payment_method = ?`,
                { replacements: [to, from] }
            );
            console.log(`   Migrated '${from}' -> '${to}': ${results.affectedRows || 0} rows`);
        }

        console.log('\n3. Converting column to ENUM with new values...');
        const enumValues = PAYMENT_METHOD_VALUES.map((v) => `'${v}'`).join(', ');
        console.log(`   New ENUM values: ${enumValues}`);

        await sequelize.query(
            `ALTER TABLE transactions MODIFY COLUMN payment_method ENUM(${enumValues}) NULL`
        );
        console.log('   Column type changed to ENUM successfully');

        console.log('\n4. Verifying migration...');
        const [counts] = await sequelize.query(
            `SELECT payment_method, COUNT(*) as count FROM transactions GROUP BY payment_method`
        );
        console.log('   Current payment_method distribution:');
        counts.forEach((row) => {
            console.log(`   - ${row.payment_method || 'NULL'}: ${row.count} records`);
        });

        console.log('\nMigration completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

migratePaymentMethod();
