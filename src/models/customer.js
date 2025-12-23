const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    class Customer extends Model {
        static associate(models) {
            Customer.belongsTo(models.Employee, {
                foreignKey: 'sales_id',
                as: 'sales',
            });

            Customer.belongsTo(models.Warehouse, {
                foreignKey: 'default_warehouse_id',
                as: 'defaultWarehouse',
            });

            Customer.hasMany(models.Transaction, {
                foreignKey: 'customer_id',
                as: 'transactions',
            });
            Customer.hasMany(models.DeliveryNote, {
                foreignKey: 'customer_id',
                as: 'delivery_notes',
            });
            Customer.hasMany(models.Order, {
                foreignKey: 'customer_id',
                as: 'orders',
            });
            Customer.hasMany(models.Consignment, {
                foreignKey: 'customer_id',
                as: 'consignments',
            });
            Customer.hasMany(models.Complaint, {
                foreignKey: 'customer_id',
                as: 'complaints',
            });

            Customer.hasMany(models.Product, {
                foreignKey: 'customer_id',
                as: 'products',
            });

            Customer.hasMany(models.OAuthAccount, {
                foreignKey: 'customer_id',
                as: 'oauthAccounts',
            });

            Customer.hasMany(models.MomoTransaction, {
                foreignKey: 'customer_id',
                as: 'momoTransactions',
            });
        }
    }

    Customer.init(
        {
            id: {
                type: DataTypes.STRING,
                primaryKey: true,
                allowNull: false,
            },
            name: {
                type: DataTypes.STRING,
                allowNull: false,
            },
            email: {
                type: DataTypes.STRING,
                allowNull: false,
                unique: true,
            },
            phone: {
                type: DataTypes.STRING,
                allowNull: true,
                unique: true,
            },
            address: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            password: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            auth_provider: {
                type: DataTypes.ENUM('local', 'google', 'mixed'),
                defaultValue: 'local',
            },
            email_verified: {
                type: DataTypes.BOOLEAN,
                defaultValue: false,
            },
            last_login_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            last_login_ip: {
                type: DataTypes.STRING(45),
                allowNull: true,
            },
            failed_login_attempts: {
                type: DataTypes.INTEGER,
                defaultValue: 0,
            },
            locked_until: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            password_reset_token: {
                type: DataTypes.STRING(255),
                allowNull: true,
            },
            password_reset_expires: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            is_active: {
                type: DataTypes.BOOLEAN,
                defaultValue: true,
            },
            balance: {
                type: DataTypes.DECIMAL(15, 0),
                defaultValue: 0,
            },
            sales_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            purchase_discount: {
                type: DataTypes.DECIMAL(5, 2),
                defaultValue: 0,
            },
            shipping_discount: {
                type: DataTypes.DECIMAL(5, 2),
                defaultValue: 0,
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            deposit_rate: {
                type: DataTypes.DECIMAL(5, 2),
                defaultValue: 70,
            },
            accumulation: {
                type: DataTypes.DECIMAL(15, 0),
                defaultValue: 0,
            },
            avatar: {
                type: DataTypes.STRING,
                allowNull: true,
            },
            default_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
        },
        {
            sequelize,
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'customers',
            modelName: 'Customer',
        }
    );

    return Customer;
};
