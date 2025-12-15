module.exports = function setupDatabase() {
    const sequelize = require('../config');
    const authorizationService = require('../services/authorizationService');
    // CẢNH BÁO:
    // - alter: true có thể gây lỗi "Too many keys specified; max 64 keys allowed"
    //   do tạo index trùng lặp khi chạy nhiều lần
    // - Chỉ sử dụng alter: true khi cần cập nhật schema
    // - Trong production, nên sử dụng migrations thay vì sync

    const syncOptions = process.env.DB_SYNC_ALTER === 'true' ? { alter: true } : {}; // Mặc định không alter để tránh lỗi duplicate indexes

    sequelize
        .sync(syncOptions)
        .then(async () => {
            console.log('Connection has been established successfully');
            console.log('Database schema synchronized with models');
            if (syncOptions.alter) {
                console.log('WARNING: alter mode is enabled - may create duplicate indexes');
            }

            // Auto-seed default permissions nếu chưa có
            try {
                const RolePermission = sequelize.models.RolePermission;
                if (RolePermission) {
                    const count = await RolePermission.count();
                    if (count === 0) {
                        console.log('Seeding default role permissions...');
                        await authorizationService.seedDefaultPermissions();
                        console.log('Default permissions seeded successfully');
                    }
                }
            } catch (seedError) {
                console.error('Error seeding permissions:', seedError);
            }
        })
        .catch((error) => {
            console.error('Unable to connect to database', error);
        });
};
