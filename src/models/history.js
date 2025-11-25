const { Model, DataTypes } = require('sequelize');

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

            History.belongsTo(models.AnonymousConsignment, {
                foreignKey: 'anonymous_id',
                as: 'anonymous',
            });

            // Warehouse association for multi-warehouse system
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
            delivery_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'delivery_notes',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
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
            complaint_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'complaints',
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
                onDelete: 'SET NULL',
            },
            status: {
                type: DataTypes.ENUM(
                    'waiting_deposit',
                    'deposited',
                    'ordering',
                    'ordered',
                    'shop_shipping',
                    'source_warehouse_received',       // NEW
                    'in_transit',                      // NEW
                    'destination_warehouse_received',  // NEW
                    'waiting_export',
                    'exported',

                    'pending',
                    'processing',
                    'completed',

                    'cancelled',

                    // Legacy statuses - keep for backward compatibility
                    'china_warehouse_received',        // DEPRECATED
                    'vietnam_warehouse_received'       // DEPRECATED
                ),
                allowNull: false,
            },
            warehouse_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'SET NULL',
                comment: 'Kho liên quan đến hành động này (nếu có)',
            },
            action_type: {
                type: DataTypes.ENUM(
                    'status_change',      // Thay đổi trạng thái thông thường
                    'warehouse_transfer', // Chuyển kho
                    'warehouse_received', // Kho nhận hàng
                    'warehouse_shipped'   // Kho xuất hàng
                ),
                allowNull: true,
                comment: 'Loại hành động (dành cho multi-warehouse system)',
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú thêm về lịch sử',
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'histories',
            modelName: 'History',
            sequelize,
        }
    );

    return History;
};
