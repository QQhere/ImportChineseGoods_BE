const { Model, DataTypes } = require('sequelize');
const { BOL_STATUS_VALUES } = require('../constants/enums');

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

            // Warehouse association
            BOL.belongsTo(models.Warehouse, {
                foreignKey: 'current_warehouse_id',
                as: 'currentWarehouse',
            });

            // Liên kết đơn trả hàng
            BOL.belongsTo(models.OrderReturn, {
                foreignKey: 'return_id',
                as: 'orderReturn',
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
                type: DataTypes.ENUM(...BOL_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'shop_shipping',
                comment: 'Trạng thái BOL',
            },
            weight: {
                type: DataTypes.FLOAT,
                allowNull: true,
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
            return_id: {
                type: DataTypes.STRING(20),
                allowNull: true,
                references: {
                    model: 'order_returns',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Liên kết đơn trả hàng (nếu BOL này thuộc đơn trả)',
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
