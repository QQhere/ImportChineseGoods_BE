const { Model, DataTypes } = require('sequelize');

const MOMO_STATUS_VALUES = ['pending', 'processing', 'completed', 'failed', 'cancelled'];
const MOMO_ORDER_TYPE_VALUES = ['deposit', 'order_payment'];

module.exports = (sequelize) => {
    class MomoTransaction extends Model {
        static associate(models) {
            MomoTransaction.belongsTo(models.Customer, {
                foreignKey: 'customer_id',
                as: 'customer',
            });

            MomoTransaction.belongsTo(models.Transaction, {
                foreignKey: 'transaction_id',
                as: 'transaction',
            });

            MomoTransaction.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });
        }
    }

    MomoTransaction.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            transaction_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'transactions',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            customer_id: {
                type: DataTypes.STRING,
                allowNull: false,
                references: {
                    model: 'customers',
                    key: 'id',
                },
                onDelete: 'CASCADE',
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
            momo_order_id: {
                type: DataTypes.STRING(50),
                allowNull: false,
                unique: true,
            },
            request_id: {
                type: DataTypes.STRING(50),
                allowNull: false,
                unique: true,
            },
            amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
            },
            order_info: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            order_type: {
                type: DataTypes.ENUM(...MOMO_ORDER_TYPE_VALUES),
                allowNull: false,
            },
            result_code: {
                type: DataTypes.INTEGER,
                allowNull: true,
            },
            message: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            momo_trans_id: {
                type: DataTypes.BIGINT,
                allowNull: true,
            },
            pay_type: {
                type: DataTypes.STRING(50),
                allowNull: true,
            },
            status: {
                type: DataTypes.ENUM(...MOMO_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'pending',
            },
            pay_url: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            qr_code_url: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            deeplink: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            raw_request: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            raw_response: {
                type: DataTypes.JSON,
                allowNull: true,
            },
            ipn_received_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            sequelize,
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            tableName: 'momo_transactions',
            modelName: 'MomoTransaction',
        }
    );

    return MomoTransaction;
};
