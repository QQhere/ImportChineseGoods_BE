const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class OAuthAccount extends Model {
        static associate(models) {
            OAuthAccount.belongsTo(models.Customer, {
                foreignKey: 'customer_id',
                as: 'customer',
            });
        }
    }

    OAuthAccount.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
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
            provider: {
                type: DataTypes.ENUM('google'),
                allowNull: false,
            },
            provider_user_id: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },
            email: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            access_token: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            refresh_token: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            profile_data: {
                type: DataTypes.JSON,
                allowNull: true,
            },
        },
        {
            sequelize,
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            tableName: 'oauth_accounts',
            modelName: 'OAuthAccount',
            indexes: [
                {
                    unique: true,
                    fields: ['provider', 'provider_user_id'],
                    name: 'unique_provider_user',
                },
            ],
        }
    );

    return OAuthAccount;
};
