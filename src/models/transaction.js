const { Model, DataTypes } = require('sequelize');
const {
    TRANSACTION_TYPE_VALUES,
    TRANSACTION_CATEGORY_VALUES,
    TRANSACTION_STATUS_VALUES,
} = require('../constants/enums');

module.exports = (sequelize) => {
    class Transaction extends Model {
        static associate(models) {
            Transaction.belongsTo(models.Customer, {
                foreignKey: 'customer_id',
                as: 'customer',
            });

            Transaction.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });

            Transaction.belongsTo(models.Employee, {
                foreignKey: 'approved_by',
                as: 'approver',
            });

            Transaction.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            Transaction.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            Transaction.belongsTo(models.AnonymousConsignment, {
                foreignKey: 'anonymous_id',
                as: 'anonymous',
            });

            Transaction.belongsTo(models.OrderReturn, {
                foreignKey: 'return_id',
                as: 'orderReturn',
            });
        }
    }

    Transaction.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            customer_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'customers',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            employee_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Nhân viên tạo giao dịch',
            },
            value: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
            },
            balance_after: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
            },
            // Type: receipt (phiếu thu) / payment (phiếu chi)
            type: {
                type: DataTypes.ENUM(...TRANSACTION_TYPE_VALUES),
                allowNull: false,
                comment: 'Loại giao dịch: receipt = phiếu thu, payment = phiếu chi',
            },
            // Category for detailed transaction classification
            category: {
                type: DataTypes.ENUM(...TRANSACTION_CATEGORY_VALUES),
                allowNull: false,
                comment: 'Danh mục chi tiết giao dịch',
            },
            content: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            status: {
                type: DataTypes.ENUM(...TRANSACTION_STATUS_VALUES),
                allowNull: false,
            },
            // Date for revenue recording (editable)
            record_date: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Ngày giờ ghi nhận doanh thu (có thể sửa)',
            },
            // Payment method
            payment_method: {
                type: DataTypes.STRING(50),
                allowNull: true,
                comment: 'Phương thức thanh toán: cash, bank_transfer, wallet, etc.',
            },
            // Reference links to related entities
            order_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Liên kết đơn hàng',
            },
            consignment_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Liên kết ký gửi',
            },
            anonymous_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'anonymous_consignments',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Liên kết hàng vô danh',
            },
            return_id: {
                type: DataTypes.STRING(20),
                allowNull: true,
                references: {
                    model: 'order_returns',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Liên kết đơn trả hàng',
            },
            // Approval tracking
            approved_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Nhân viên duyệt giao dịch',
            },
            approved_at: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Thời gian duyệt',
            },
            notes: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú nội bộ',
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'transactions',
            modelName: 'Transaction',
            sequelize,
        }
    );

    // Hook to set default record_date
    Transaction.beforeCreate(async (transaction) => {
        if (!transaction.record_date) {
            transaction.record_date = new Date();
        }
    });

    return Transaction;
};
