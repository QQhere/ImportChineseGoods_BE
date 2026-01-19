require('dotenv').config();

const { Sequelize, DataTypes } = require('sequelize');
const { DEFAULT_ROLE_PERMISSIONS } = require('../src/constants/permissions');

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

const RolePermission = sequelize.define(
    'RolePermission',
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        role: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        permissions: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
    },
    {
        tableName: 'role_permissions',
        timestamps: false,
    }
);

async function resetPermissions() {
    try {
        await sequelize.authenticate();
        console.log('Connected to database');

        const roleDescriptions = {
            admin: 'Quản trị viên - Có toàn quyền trong hệ thống',
            accountant: 'Kế toán - Quản lý giao dịch và thống kê',
            sales: 'Cộng tác viên - Giới thiệu khách hàng và nhận hoa hồng',
            order: 'Nhân viên đặt hàng - Xử lý đơn hàng và đơn ký gửi',
            warehouse: 'Nhân viên kho - Quản lý kho và phiếu giao hàng',
        };

        for (const [role, permissions] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
            const [rolePermission, created] = await RolePermission.findOrCreate({
                where: { role },
                defaults: {
                    permissions,
                    description: roleDescriptions[role],
                },
            });

            if (!created) {
                rolePermission.permissions = permissions;
                rolePermission.description = roleDescriptions[role];
                await rolePermission.save();
                console.log(`Updated permissions for role: ${role}`);
            } else {
                console.log(`Created permissions for role: ${role}`);
            }

            console.log(`  - ${role}: ${permissions.length} permissions`);
        }

        console.log('\nPermissions reset successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

resetPermissions();
