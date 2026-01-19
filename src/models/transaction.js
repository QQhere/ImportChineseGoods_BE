const { Model, DataTypes } = require('sequelize');
const {
    TRANSACTION_TYPE_VALUES,
    TRANSACTION_CATEGORY_VALUES,
    TRANSACTION_STATUS_VALUES,
    PAYMENT_METHOD_VALUES,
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

            Transaction.hasOne(models.MomoTransaction, {
                foreignKey: 'transaction_id',
                as: 'momoTransaction',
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
            },
            value: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
            },
            balance_after: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
            },
            type: {
                type: DataTypes.ENUM(...TRANSACTION_TYPE_VALUES),
                allowNull: false,
            },
            category: {
                type: DataTypes.ENUM(...TRANSACTION_CATEGORY_VALUES),
                allowNull: false,
            },
            content: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            status: {
                type: DataTypes.ENUM(...TRANSACTION_STATUS_VALUES),
                allowNull: false,
            },
            record_date: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            payment_method: {
                type: DataTypes.ENUM(...PAYMENT_METHOD_VALUES),
                allowNull: true,
            },
            order_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            consignment_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                onDelete: 'SET NULL',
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
            return_id: {
                type: DataTypes.STRING(20),
                allowNull: true,
                references: {
                    model: 'order_returns',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            approved_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            approved_at: {
                type: DataTypes.DATE,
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
            tableName: 'transactions',
            modelName: 'Transaction',
            sequelize,
        }
    );

    Transaction.beforeCreate(async (transaction) => {
        if (!transaction.record_date) {
            transaction.record_date = new Date();
        }
    });

    return Transaction;
};
