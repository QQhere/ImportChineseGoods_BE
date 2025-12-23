const { Model, DataTypes } = require('sequelize');
const { EMPLOYEE_ROLE_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class RolePermission extends Model {
        static associate(models) {}
    }

    RolePermission.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            role: {
                type: DataTypes.ENUM(...EMPLOYEE_ROLE_VALUES),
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
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'role_permissions',
            modelName: 'RolePermission',
            sequelize,
        }
    );

    return RolePermission;
};
