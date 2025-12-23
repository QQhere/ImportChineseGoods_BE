const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class EmployeePermission extends Model {
        static associate(models) {
            EmployeePermission.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });
        }
    }

    EmployeePermission.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            employee_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                unique: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
            },
            granted_permissions: {
                type: DataTypes.JSON,
                allowNull: false,
                defaultValue: [],
            },
            revoked_permissions: {
                type: DataTypes.JSON,
                allowNull: false,
                defaultValue: [],
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'employee_permissions',
            modelName: 'EmployeePermission',
            sequelize,
        }
    );

    return EmployeePermission;
};
