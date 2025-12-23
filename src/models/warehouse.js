const { Model, DataTypes } = require('sequelize');
const { WAREHOUSE_REGION_VALUES, WAREHOUSE_TYPE_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class Warehouse extends Model {
        static associate(models) {
            Warehouse.hasMany(models.Order, {
                foreignKey: 'source_warehouse_id',
                as: 'sourceOrders',
            });

            Warehouse.hasMany(models.Order, {
                foreignKey: 'destination_warehouse_id',
                as: 'destinationOrders',
            });

            Warehouse.hasMany(models.Order, {
                foreignKey: 'current_warehouse_id',
                as: 'currentOrders',
            });

            Warehouse.hasMany(models.Consignment, {
                foreignKey: 'source_warehouse_id',
                as: 'sourceConsignments',
            });

            Warehouse.hasMany(models.Consignment, {
                foreignKey: 'destination_warehouse_id',
                as: 'destinationConsignments',
            });

            Warehouse.hasMany(models.Consignment, {
                foreignKey: 'current_warehouse_id',
                as: 'currentConsignments',
            });

            Warehouse.hasMany(models.Customer, {
                foreignKey: 'default_warehouse_id',
                as: 'customers',
            });

            Warehouse.hasMany(models.OrderWarehouseTracking, {
                foreignKey: 'warehouse_id',
                as: 'warehouseTrackings',
            });
        }
    }

    Warehouse.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            code: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            address: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            region: {
                type: DataTypes.ENUM(...WAREHOUSE_REGION_VALUES),
                allowNull: false,
            },
            type: {
                type: DataTypes.ENUM(...WAREHOUSE_TYPE_VALUES),
                allowNull: false,
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
            },
            capacity: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            current_load: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            manager_name: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            phone: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            email: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            notes: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'warehouses',
            modelName: 'Warehouse',
            sequelize,
        }
    );

    return Warehouse;
};
