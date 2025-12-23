const { Model, DataTypes } = require('sequelize');
const { WAREHOUSE_TRACKING_ACTION_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class OrderWarehouseTracking extends Model {
        static associate(models) {
            OrderWarehouseTracking.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            OrderWarehouseTracking.belongsTo(models.Warehouse, {
                foreignKey: 'warehouse_id',
                as: 'warehouse',
            });

            OrderWarehouseTracking.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });
        }
    }

    OrderWarehouseTracking.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            order_id: {
                type: DataTypes.STRING,
                allowNull: false,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'RESTRICT',
            },
            action: {
                type: DataTypes.ENUM(...WAREHOUSE_TRACKING_ACTION_VALUES),
                allowNull: false,
            },
            is_current: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            employee_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            action_time: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW,
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'order_warehouse_trackings',
            modelName: 'OrderWarehouseTracking',
            sequelize,
            indexes: [
                {
                    fields: ['order_id', 'warehouse_id'],
                    name: 'idx_order_warehouse',
                },
                {
                    fields: ['order_id', 'is_current'],
                    name: 'idx_order_current',
                },
                {
                    fields: ['warehouse_id', 'action_time'],
                    name: 'idx_warehouse_time',
                },
            ],
        }
    );

    return OrderWarehouseTracking;
};
