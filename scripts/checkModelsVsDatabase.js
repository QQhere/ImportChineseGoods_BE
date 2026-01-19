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

async function checkModelsVsDatabase() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database\n');

        // Get all tables
        const [tables] = await sequelize.query(
            `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?`,
            { replacements: [process.env.DB_NAME] }
        );

        console.log('='.repeat(80));
        console.log('DATABASE TABLES AND COLUMNS');
        console.log('='.repeat(80));

        for (const table of tables) {
            const tableName = table.TABLE_NAME;
            console.log(`\n📋 Table: ${tableName}`);
            console.log('-'.repeat(60));

            const [columns] = await sequelize.query(
                `SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, COLUMN_KEY
                 FROM INFORMATION_SCHEMA.COLUMNS
                 WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
                 ORDER BY ORDINAL_POSITION`,
                { replacements: [process.env.DB_NAME, tableName] }
            );

            for (const col of columns) {
                const nullable = col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL';
                const key = col.COLUMN_KEY ? `[${col.COLUMN_KEY}]` : '';
                const defaultVal = col.COLUMN_DEFAULT ? `DEFAULT: ${col.COLUMN_DEFAULT}` : '';

                // Show ENUM values if applicable
                let type = col.COLUMN_TYPE;
                if (col.DATA_TYPE === 'enum') {
                    type = col.COLUMN_TYPE;
                }

                console.log(`  - ${col.COLUMN_NAME}: ${type} ${nullable} ${key} ${defaultVal}`);
            }
        }

        console.log('\n' + '='.repeat(80));
        console.log('ENUM COLUMNS DETAILS');
        console.log('='.repeat(80));

        const [enumColumns] = await sequelize.query(
            `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE
             FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND DATA_TYPE = 'enum'
             ORDER BY TABLE_NAME, COLUMN_NAME`,
            { replacements: [process.env.DB_NAME] }
        );

        for (const col of enumColumns) {
            console.log(`\n📌 ${col.TABLE_NAME}.${col.COLUMN_NAME}`);
            console.log(`   ${col.COLUMN_TYPE}`);
        }

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkModelsVsDatabase();
