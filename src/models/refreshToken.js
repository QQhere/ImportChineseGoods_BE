const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class RefreshToken extends Model {
        static associate(models) {}

        isExpired() {
            return new Date() > this.expires_at;
        }

        isValid() {
            return !this.is_revoked && !this.isExpired();
        }
    }

    RefreshToken.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            token_hash: {
                type: DataTypes.STRING(255),
                allowNull: false,
                unique: true,
            },
            user_id: {
                type: DataTypes.STRING(255),
                allowNull: false,
            },
            user_type: {
                type: DataTypes.ENUM('customer', 'employee'),
                allowNull: false,
            },
            expires_at: {
                type: DataTypes.DATE,
                allowNull: false,
            },
            is_revoked: {
                type: DataTypes.BOOLEAN,
                allowNull: false,
                defaultValue: false,
            },
            device_info: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            ip_address: {
                type: DataTypes.STRING(45),
                allowNull: true,
            },
            last_used_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            sequelize,
            timestamps: true,
            createdAt: 'created_at',
            updatedAt: 'updated_at',
            tableName: 'refresh_tokens',
            modelName: 'RefreshToken',
            indexes: [
                {
                    fields: ['user_id', 'user_type'],
                    name: 'idx_user',
                },
                {
                    fields: ['expires_at'],
                    name: 'idx_expires',
                },
                {
                    fields: ['is_revoked'],
                    name: 'idx_revoked',
                },
            ],
        }
    );

    return RefreshToken;
};
