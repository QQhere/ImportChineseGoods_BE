const { Model, DataTypes } = require('sequelize');

const MOMO_STATUS_VALUES = ['pending', 'processing', 'completed', 'failed', 'cancelled'];

module.exports = (sequelize) => {
    class MomoTransaction extends Model {
        static associate(models) {
            MomoTransaction.belongsTo(models.Transaction, {
                foreignKey: 'transaction_id',
                as: 'transaction',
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
                allowNull: false,
                references: {
                    model: 'transactions',
                    key: 'id',
                },
                onDelete: 'CASCADE',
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
