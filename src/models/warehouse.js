const { Model, DataTypes } = require('sequelize');
const { WAREHOUSE_REGION_VALUES, WAREHOUSE_TYPE_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class Warehouse extends Model {
        static associate(models) {
            // New associations for multi-warehouse system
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

            // OrderWarehouseTracking association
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
                comment: 'Mã kho duy nhất (VD: TQ-GZ-01, VN-HN-01)',
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
                comment: 'Tên kho',
            },
            address: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Địa chỉ kho',
            },
            region: {
                type: DataTypes.ENUM(...WAREHOUSE_REGION_VALUES),
                allowNull: false,
                comment: 'Khu vực: china (Trung Quốc) hoặc vietnam (Việt Nam)',
            },
            type: {
                type: DataTypes.ENUM(...WAREHOUSE_TYPE_VALUES),
                allowNull: false,
                comment: 'Loại kho: source (kho nguồn) hoặc destination (kho đích)',
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: true,
                comment: 'Kho còn hoạt động không',
            },
            capacity: {
                type: DataTypes.INTEGER,
                allowNull: true,
                comment: 'Sức chứa kho (tùy chọn)',
            },
            current_load: {
                type: DataTypes.INTEGER,
                allowNull: false,
                defaultValue: 0,
                comment: 'Số đơn hàng đang lưu trong kho',
            },
            manager_name: {
                type: DataTypes.STRING,
                allowNull: true,
                comment: 'Tên quản lý kho',
            },
            phone: {
                type: DataTypes.STRING,
                allowNull: true,
                comment: 'Số điện thoại liên hệ',
            },
            email: {
                type: DataTypes.STRING,
                allowNull: true,
                comment: 'Email liên hệ',
            },
            notes: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú về kho',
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
