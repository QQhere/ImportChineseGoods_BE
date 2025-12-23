const { Model, DataTypes } = require('sequelize');
const {
    HISTORY_ENTITY_TYPE_VALUES,
    HISTORY_ACTOR_TYPE_VALUES,
    HISTORY_STATUS_VALUES,
} = require('../constants/enums');

module.exports = (sequelize) => {
    class History extends Model {
        static associate(models) {
            History.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            History.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            History.belongsTo(models.AnonymousConsignment, {
                foreignKey: 'anonymous_id',
                as: 'anonymous',
            });

            History.belongsTo(models.OrderReturn, {
                foreignKey: 'return_id',
                as: 'orderReturn',
            });

            History.belongsTo(models.DeliveryNote, {
                foreignKey: 'delivery_id',
                as: 'delivery',
            });

            History.belongsTo(models.Complaint, {
                foreignKey: 'complaint_id',
                as: 'complaint',
            });

            History.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });

            History.belongsTo(models.Warehouse, {
                foreignKey: 'warehouse_id',
                as: 'warehouse',
            });
        }
    }

    History.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },

            order_id: {
                type: DataTypes.STRING,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },
            consignment_id: {
                type: DataTypes.STRING,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },
            anonymous_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'anonymous_consignments',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },
            return_id: {
                type: DataTypes.STRING(20),
                references: {
                    model: 'order_returns',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },
            delivery_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'delivery_notes',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },
            complaint_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'complaints',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
            },

            entity_type: {
                type: DataTypes.ENUM(...HISTORY_ENTITY_TYPE_VALUES),
                allowNull: false,
            },

            previous_status: {
                type: DataTypes.STRING(50),
                allowNull: true,
            },
            new_status: {
                type: DataTypes.STRING(50),
                allowNull: true,
            },
            status: {
                type: DataTypes.ENUM(...HISTORY_STATUS_VALUES),
                allowNull: true,
            },

            employee_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'SET NULL',
            },
            employee_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
            },
            performed_by: {
                type: DataTypes.ENUM(...HISTORY_ACTOR_TYPE_VALUES),
                allowNull: true,
                defaultValue: 'employee',
            },

            warehouse_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'SET NULL',
            },
            warehouse_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
            },

            amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
            },
            metadata: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            ip_address: {
                type: DataTypes.STRING(45),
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
            tableName: 'histories',
            modelName: 'History',
            sequelize,
            indexes: [
                { fields: ['order_id'] },
                { fields: ['consignment_id'] },
                { fields: ['anonymous_id'] },
                { fields: ['return_id'] },
                { fields: ['delivery_id'] },
                { fields: ['entity_type'] },
                { fields: ['action_time'] },
            ],
        }
    );

    return History;
};
