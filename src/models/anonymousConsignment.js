const { Model, DataTypes } = require('sequelize');
const employee = require('./employee');

module.exports = (sequelize) => {
    class AnonymousConsignment extends Model {
        static associate(models) {
            AnonymousConsignment.hasOne(models.BOL, {
                foreignKey: 'anonymous_id',
                as: 'bol_anonymous',
            });

            AnonymousConsignment.hasMany(models.History, {
                foreignKey: 'anonymous_id',
                as: 'histories',
            });
        }
    }

    AnonymousConsignment.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            status: {
                type: DataTypes.ENUM(
                    'source_warehouse_received',       // NEW - Kho nguồn đã nhận (thay china_warehouse_received)
                    'in_transit',                      // NEW - Đang trung chuyển qua kho trung gian
                    'destination_warehouse_received',  // NEW - Kho đích đã nhận (thay vietnam_warehouse_received)
                    // Legacy statuses - keep for backward compatibility during migration
                    'china_warehouse_received',        // DEPRECATED - use source_warehouse_received
                    'vietnam_warehouse_received'       // DEPRECATED - use destination_warehouse_received
                ),
                allowNull: false,
                comment: 'Trạng thái lô hàng ẩn danh (đã cập nhật với 3 trạng thái mới)',
            },
            weight: {
                type: DataTypes.DECIMAL(10, 2),
                allowNull: true,
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'anonymous_consignments',
            sequelize,
            modelName: 'AnonymousConsignment',
        }
    );

    AnonymousConsignment.afterCreate(async (anonymous, options) => {
        const History = sequelize.models.History;
        await History.create(
            {
                anonymous_id: anonymous.id,
                status: anonymous.status,
                employee_id: options.user?.id || null,
            },
            { transaction: options.transaction }
        );
    });

    AnonymousConsignment.afterUpdate(async (anonymous, options) => {
        const History = sequelize.models.History;

        if (anonymous._previousDataValues.status !== anonymous.status) {
            const employeeId = options.user?.id || anonymous?.employee_id || null;

            await History.create(
                {
                    anonymous_id: anonymous.id,
                    status: anonymous.status,
                    employee_id: employeeId,
                },
                { transaction: options.transaction }
            );
        }
    });

    return AnonymousConsignment;
};
