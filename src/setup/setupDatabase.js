const DatabaseChecker = require('./databaseChecker');

module.exports = async function setupDatabase() {
    const sequelize = require('../config');
    const authorizationService = require('../services/authorizationService');

    try {
        const dbChecker = new DatabaseChecker(sequelize);

        const connected = await dbChecker.checkConnection();
        if (!connected) {
            throw new Error('Cannot connect to database');
        }

        await dbChecker.runMigrations();

        const syncOptions = process.env.DB_SYNC_ALTER === 'true' ? { alter: true } : {};
        await sequelize.sync(syncOptions);

        await dbChecker.validateSchema();

        try {
            const RolePermission = sequelize.models.RolePermission;
            if (RolePermission) {
                const count = await RolePermission.count();
                if (count === 0) {
                    await authorizationService.seedDefaultPermissions();
                }
            }
        } catch (seedError) {
            console.error('Seed permissions error:', seedError.message);
        }

        const { tableCount, stats } = await dbChecker.getStats();
        console.log(`Database ready: ${tableCount} tables`);
    } catch (error) {
        console.error('Database init failed:', error.message);
        throw error;
    }
};
