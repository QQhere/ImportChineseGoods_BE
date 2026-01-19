/**
 * Database Checker
 * Kiểm tra và đồng bộ database với models khi khởi động
 */

const migrations = require('./databaseMigrations');

class DatabaseChecker {
    constructor(sequelize) {
        this.sequelize = sequelize;
        this.sequelize.options.logging = false;
        this.dbName = process.env.DB_NAME;
    }

    async checkConnection() {
        try {
            await this.sequelize.authenticate();
            return true;
        } catch (error) {
            console.error('✗ Database connection failed:', error.message);
            return false;
        }
    }

    async checkDatabaseExists() {
        try {
            const [results] = await this.sequelize.query(
                `SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?`,
                { replacements: [this.dbName] }
            );
            return results.length > 0;
        } catch (error) {
            return false;
        }
    }

    async getTables() {
        const [tables] = await this.sequelize.query(
            `SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES
             WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'`,
            { replacements: [this.dbName] }
        );
        return tables.map((t) => t.TABLE_NAME);
    }

    async getTableColumns(tableName) {
        const [columns] = await this.sequelize.query(
            `SELECT COLUMN_NAME, DATA_TYPE, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT
             FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
             ORDER BY ORDINAL_POSITION`,
            { replacements: [this.dbName, tableName] }
        );
        return columns;
    }

    async runMigrations() {
        let migrationsRun = 0;

        for (const migration of migrations) {
            try {
                const needsRun = await migration.check(this.sequelize);
                if (needsRun) {
                    const success = await migration.up(this.sequelize);
                    if (success) {
                        console.log(`Migration: ${migration.name}`);
                        migrationsRun++;
                    }
                }
            } catch (error) {
                console.error(`Migration error "${migration.name}":`, error.message);
            }
        }

        return migrationsRun;
    }

    async validateSchema() {
        const models = this.sequelize.models;
        const dbTables = await this.getTables();
        const issues = [];

        for (const [modelName, model] of Object.entries(models)) {
            const tableName = model.tableName || model.name;

            if (!dbTables.includes(tableName)) {
                continue;
            }

            const dbColumns = await this.getTableColumns(tableName);
            const dbColumnNames = dbColumns.map((c) => c.COLUMN_NAME);
            const modelAttributes = model.rawAttributes;

            for (const [attrName, attr] of Object.entries(modelAttributes)) {
                const fieldName = attr.field || attrName;
                if (!dbColumnNames.includes(fieldName)) {
                    issues.push({
                        type: 'missing_in_db',
                        table: tableName,
                        column: fieldName,
                        message: `Column "${fieldName}" in model "${modelName}" not found in database`,
                    });
                }
            }

            for (const dbCol of dbColumns) {
                if (dbCol.DATA_TYPE === 'enum') {
                    const modelAttr = Object.entries(modelAttributes).find(
                        ([name, attr]) => (attr.field || name) === dbCol.COLUMN_NAME
                    );

                    if (modelAttr) {
                        const [, attr] = modelAttr;
                        if (attr.type && attr.type.values) {
                            const modelValues = attr.type.values.sort();
                            const dbEnumMatch = dbCol.COLUMN_TYPE.match(/enum\((.+)\)/);
                            if (dbEnumMatch) {
                                const dbValues = dbEnumMatch[1]
                                    .split(',')
                                    .map((v) => v.trim().replace(/'/g, ''))
                                    .sort();

                                if (modelValues.join(',') !== dbValues.join(',')) {
                                    issues.push({
                                        type: 'enum_mismatch',
                                        table: tableName,
                                        column: dbCol.COLUMN_NAME,
                                        message: `ENUM mismatch: ${tableName}.${dbCol.COLUMN_NAME}`,
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }

        return issues;
    }

    async getStats() {
        const tables = await this.getTables();
        const stats = {};
        const importantTables = ['customers', 'employees', 'orders', 'consignments', 'transactions'];

        for (const table of importantTables) {
            if (tables.includes(table)) {
                try {
                    const [[result]] = await this.sequelize.query(
                        `SELECT COUNT(*) as count FROM \`${table}\``
                    );
                    stats[table] = result.count;
                } catch (error) {
                    stats[table] = 0;
                }
            }
        }

        return { tableCount: tables.length, stats };
    }
}

module.exports = DatabaseChecker;
