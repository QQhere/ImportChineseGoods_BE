const { Model, DataTypes } = require('sequelize');
const {
    HISTORY_ENTITY_TYPE_VALUES,
    HISTORY_ACTOR_TYPE_VALUES,
    HISTORY_STATUS_VALUES,
} = require('../constants/enums');

module.exports = (sequelize) => {
    class History extends Model {
        static associate(models) {
            // Đơn đặt hàng
            History.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            // Đơn ký gửi
            History.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            // Đơn vô danh
            History.belongsTo(models.AnonymousConsignment, {
                foreignKey: 'anonymous_id',
                as: 'anonymous',
            });

            // Đơn hoàn tiền/trả hàng
            History.belongsTo(models.OrderReturn, {
                foreignKey: 'return_id',
                as: 'orderReturn',
            });

            // Phiếu xuất kho
            History.belongsTo(models.DeliveryNote, {
                foreignKey: 'delivery_id',
                as: 'delivery',
            });

            // Khiếu nại
            History.belongsTo(models.Complaint, {
                foreignKey: 'complaint_id',
                as: 'complaint',
            });

            // Người thực hiện
            History.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });

            // Kho liên quan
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

            // ═══════════════════════════════════════════════════════════════
            // LIÊN KẾT ĐỐI TƯỢNG (chỉ 1 trong các field này có giá trị)
            // ═══════════════════════════════════════════════════════════════

            order_id: {
                type: DataTypes.STRING,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Đơn đặt hàng',
            },
            consignment_id: {
                type: DataTypes.STRING,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Đơn ký gửi',
            },
            anonymous_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'anonymous_consignments',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Đơn vô danh',
            },
            return_id: {
                type: DataTypes.STRING(20),
                references: {
                    model: 'order_returns',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Đơn hoàn tiền/trả hàng',
            },
            delivery_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'delivery_notes',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Phiếu xuất kho',
            },
            complaint_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'complaints',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'CASCADE',
                comment: 'Khiếu nại',
            },

            // ═══════════════════════════════════════════════════════════════
            // LOẠI ĐỐI TƯỢNG
            // ═══════════════════════════════════════════════════════════════

            entity_type: {
                type: DataTypes.ENUM(...HISTORY_ENTITY_TYPE_VALUES),
                allowNull: false,
                comment: 'Loại đối tượng',
            },

            // ═══════════════════════════════════════════════════════════════
            // TRẠNG THÁI
            // ═══════════════════════════════════════════════════════════════

            previous_status: {
                type: DataTypes.STRING(50),
                allowNull: true,
                comment: 'Trạng thái trước khi thay đổi',
            },
            new_status: {
                type: DataTypes.STRING(50),
                allowNull: true,
                comment: 'Trạng thái sau khi thay đổi',
            },
            // Giữ lại field status cũ để backward compatible
            status: {
                type: DataTypes.ENUM(...HISTORY_STATUS_VALUES),
                allowNull: true,
                comment: 'Trạng thái (backward compatible)',
            },

            // ═══════════════════════════════════════════════════════════════
            // THÔNG TIN NGƯỜI THỰC HIỆN
            // ═══════════════════════════════════════════════════════════════

            employee_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'SET NULL',
                comment: 'Nhân viên thực hiện',
            },
            employee_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
                comment: 'Tên nhân viên (snapshot)',
            },
            performed_by: {
                type: DataTypes.ENUM(...HISTORY_ACTOR_TYPE_VALUES),
                allowNull: true,
                defaultValue: 'employee',
                comment: 'Ai thực hiện hành động',
            },

            // ═══════════════════════════════════════════════════════════════
            // THÔNG TIN KHO (nếu có)
            // ═══════════════════════════════════════════════════════════════

            warehouse_id: {
                type: DataTypes.INTEGER,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                allowNull: true,
                onDelete: 'SET NULL',
                comment: 'Kho liên quan',
            },
            warehouse_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
                comment: 'Tên kho (snapshot)',
            },

            // ═══════════════════════════════════════════════════════════════
            // THÔNG TIN BỔ SUNG
            // ═══════════════════════════════════════════════════════════════

            amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
                comment: 'Số tiền liên quan (thanh toán, hoàn tiền)',
            },
            metadata: {
                type: DataTypes.JSON,
                allowNull: true,
                comment: 'Dữ liệu bổ sung dạng JSON',
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú',
            },
            ip_address: {
                type: DataTypes.STRING(45),
                allowNull: true,
                comment: 'Địa chỉ IP người thực hiện',
            },

            // ═══════════════════════════════════════════════════════════════
            // THỜI GIAN
            // ═══════════════════════════════════════════════════════════════

            action_time: {
                type: DataTypes.DATE,
                allowNull: false,
                defaultValue: DataTypes.NOW,
                comment: 'Thời gian thực hiện hành động',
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
