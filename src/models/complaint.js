const { Model, DataTypes } = require('sequelize');
const { COMPLAINT_TYPE_VALUES, COMPLAINT_STATUS_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class Complaint extends Model {
        static associate(models) {
            Complaint.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            Complaint.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            Complaint.belongsTo(models.Employee, {
                foreignKey: 'employee_id',
                as: 'employee',
            });
            Complaint.belongsTo(models.Customer, {
                foreignKey: 'customer_id',
                as: 'customer',
            });
            Complaint.hasMany(models.History, {
                foreignKey: 'complaint_id',
                as: 'histories',
            });
        }
    }

    Complaint.init(
        {
            id: {
                type: DataTypes.INTEGER,
                primaryKey: true,
                autoIncrement: true,
            },
            order_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'orders',
                    key: 'id',
                },
            },
            consignment_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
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
            image_url: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            description: {
                type: DataTypes.TEXT,
                allowNull: true,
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
            type: {
                type: DataTypes.ENUM(...COMPLAINT_TYPE_VALUES),
                allowNull: false,
            },
            status: {
                type: DataTypes.ENUM(...COMPLAINT_STATUS_VALUES),
                allowNull: false,
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'complaints',
            modelName: 'Complaint',
            sequelize,
        }
    );

    Complaint.afterCreate(async (complaint, options) => {
        const History = sequelize.models.History;
        await History.create(
            {
                complaint_id: complaint.id,
                status: complaint.status,
                entity_type: 'complaint',
            },
            { transaction: options.transaction }
        );
    });

    Complaint.afterUpdate(async (complaint, options) => {
        const History = sequelize.models.History;
        if (complaint._previousDataValues.status !== complaint.status) {
            const employeeId = options.user?.id || complaint.employee_id || null;

            await History.create(
                {
                    complaint_id: complaint.id,
                    status: complaint.status,
                    employee_id: employeeId,
                    entity_type: 'complaint',
                },
                { transaction: options.transaction }
            );
        }
    });

    return Complaint;
};
