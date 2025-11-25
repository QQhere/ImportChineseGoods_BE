const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class BOL extends Model {
        static associate(models) {
            BOL.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            BOL.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            BOL.belongsTo(models.AnonymousConsignment, {
                foreignKey: 'anonymous_id',
                as: 'anonymous',
            });

            // Warehouse associations
            BOL.belongsTo(models.Warehouse, {
                foreignKey: 'source_warehouse_id',
                as: 'sourceWarehouse',
            });

            BOL.belongsTo(models.Warehouse, {
                foreignKey: 'current_warehouse_id',
                as: 'currentWarehouse',
            });
        }
    }

    BOL.init(
        {
            bol_code: {
                type: DataTypes.STRING,
                primaryKey: true,
            },
            order_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            consignment_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                onDelete: 'CASCADE',
            },
            anonymous_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'anonymous_consignments',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            status: {
                type: DataTypes.ENUM(
                    'shop_shipping',
                    'source_warehouse_received',       // NEW - Kho nguồn đã nhận (thay china_warehouse_received)
                    'in_transit',                      // NEW - Đang trung chuyển qua kho trung gian
                    'destination_warehouse_received',  // NEW - Kho đích đã nhận (thay vietnam_warehouse_received)
                    'waiting_export',
                    'exported',
                    'cancelled',
                    // Legacy statuses - keep for backward compatibility during migration
                    'china_warehouse_received',        // DEPRECATED - use source_warehouse_received
                    'vietnam_warehouse_received'       // DEPRECATED - use destination_warehouse_received
                ),
                allowNull: false,
                defaultValue: 'shop_shipping',
                comment: 'Trạng thái BOL (đã cập nhật với 3 trạng thái mới)',
            },
            weight: {
                type: DataTypes.FLOAT,
                allowNull: true,
            },
            source_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                comment: 'Kho nguồn (kho TQ nơi nhận hàng đầu tiên)',
            },
            current_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                comment: 'Kho hiện tại của BOL',
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'bols',
            modelName: 'BOL',
            sequelize,
        }
    );

    return BOL;
};
