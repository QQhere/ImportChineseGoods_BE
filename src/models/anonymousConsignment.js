const { Model, DataTypes } = require('sequelize');
const { BOL_STATUS_VALUES } = require('../constants/enums');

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
                type: DataTypes.ENUM(...BOL_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'source_warehouse_received',
                comment: 'Trạng thái lô hàng ẩn danh',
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
        const Employee = sequelize.models.Employee;
        const employeeId = options.user?.id || null;
        let employeeName = null;

        if (employeeId) {
            const employee = await Employee.findByPk(employeeId);
            employeeName = employee?.name || null;
        }

        await History.create(
            {
                anonymous_id: anonymous.id,
                entity_type: 'anonymous',
                new_status: anonymous.status,
                status: anonymous.status,
                employee_id: employeeId,
                employee_name: employeeName,
                performed_by: employeeId ? 'employee' : 'system',
                action_time: new Date(),
                note: `Tạo đơn vô danh #${anonymous.id}`,
            },
            { transaction: options.transaction }
        );
    });

    AnonymousConsignment.afterUpdate(async (anonymous, options) => {
        const History = sequelize.models.History;
        const Employee = sequelize.models.Employee;

        if (anonymous._previousDataValues.status !== anonymous.status) {
            const employeeId = options.user?.id || anonymous?.employee_id || null;
            let employeeName = null;

            if (employeeId) {
                const employee = await Employee.findByPk(employeeId);
                employeeName = employee?.name || null;
            }

            await History.create(
                {
                    anonymous_id: anonymous.id,
                    entity_type: 'anonymous',
                    previous_status: anonymous._previousDataValues.status,
                    new_status: anonymous.status,
                    status: anonymous.status,
                    employee_id: employeeId,
                    employee_name: employeeName,
                    performed_by: employeeId ? 'employee' : 'system',
                    action_time: new Date(),
                    note: `Cập nhật trạng thái đơn vô danh #${anonymous.id}`,
                },
                { transaction: options.transaction }
            );
        }
    });

    return AnonymousConsignment;
};
