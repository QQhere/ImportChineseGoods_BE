module.exports = function setupDatabase() {
    const sequelize = require('../config');
    // CẢNH BÁO:
    // - alter: true có thể gây lỗi "Too many keys specified; max 64 keys allowed"
    //   do tạo index trùng lặp khi chạy nhiều lần
    // - Chỉ sử dụng alter: true khi cần cập nhật schema
    // - Trong production, nên sử dụng migrations thay vì sync

    const syncOptions = process.env.DB_SYNC_ALTER === 'true'
        ? { alter: true }
        : {}; // Mặc định không alter để tránh lỗi duplicate indexes

    sequelize
        .sync(syncOptions)
        .then(() => {
            console.log('Connection has been established successfully');
            console.log('Database schema synchronized with models');
            if (syncOptions.alter) {
                console.log('WARNING: alter mode is enabled - may create duplicate indexes');
            }
        })
        .catch((error) => {
            console.error('Unable to connect to database', error);
        });
};
