const { Model, DataTypes } = require('sequelize');
const { CONSIGNMENT_STATUS_VALUES, PAYMENT_STATUS_VALUES } = require('../constants/enums');

module.exports = (sequelize) => {
    class Consignment extends Model {
        static associate(models) {
            Consignment.belongsTo(models.Customer, {
                foreignKey: 'customer_id',
                as: 'customer',
            });

            Consignment.belongsTo(models.Warehouse, {
                foreignKey: 'source_warehouse_id',
                as: 'sourceWarehouse',
            });

            Consignment.belongsTo(models.Warehouse, {
                foreignKey: 'destination_warehouse_id',
                as: 'destinationWarehouse',
            });

            Consignment.belongsTo(models.Warehouse, {
                foreignKey: 'current_warehouse_id',
                as: 'currentWarehouse',
            });

            Consignment.belongsTo(models.DeliveryNote, {
                foreignKey: 'delivery_id',
                as: 'delivery',
            });
            Consignment.hasMany(models.Complaint, {
                foreignKey: 'consignment_id',
                as: 'complaints',
            });
            Consignment.hasMany(models.History, {
                foreignKey: 'consignment_id',
                as: 'histories',
            });
            Consignment.hasOne(models.BOL, {
                foreignKey: 'consignment_id',
                as: 'bol',
            });

            Consignment.hasMany(models.OrderReturn, {
                foreignKey: 'consignment_id',
                as: 'returns',
            });
        }
    }

    Consignment.init(
        {
            id: {
                type: DataTypes.STRING,
                primaryKey: true,
            },
            customer_id: {
                type: DataTypes.STRING,
                allowNull: false,
                references: {
                    model: 'customers',
                    key: 'id',
                },
                onDelete: 'RESTRICT',
            },
            status: {
                type: DataTypes.ENUM(...CONSIGNMENT_STATUS_VALUES),
                allowNull: false,
            },
            shipping_fee: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
            },
            incurred_fee: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
            },
            weight: {
                type: DataTypes.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0,
            },
            weight_fee: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
            },
            original_weight_fee: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
            },
            shipping_discount: {
                type: DataTypes.DECIMAL(5, 2),
                allowNull: true,
                defaultValue: 0,
            },
            total_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
            },
            amount_paid: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
            },
            outstanding_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: true,
            },
            note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            source_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            destination_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            current_warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            delivery_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'delivery_notes',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            payment_status: {
                type: DataTypes.ENUM(...PAYMENT_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'unpaid',
            },

        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'consignments',
            modelName: 'Consignment',
            sequelize,
        }
    );

    Consignment.beforeCreate(async (consignment, options) => {
        const Parameter = sequelize.models.Parameter;
        const Customer = sequelize.models.Customer;

        const weightFeeParameter = await Parameter.findOne({ where: { type: 'weight_fee' } });
        const originalWeightFeeParameter = await Parameter.findOne({
            where: { type: 'original_weight_fee' },
        });
        consignment.weight_fee = weightFeeParameter.value;
        consignment.original_weight_fee = originalWeightFeeParameter.value;

        const customer = await Customer.findOne({ where: { id: consignment.customer_id } });
        consignment.shipping_discount = customer.shipping_discount;

        consignment.shipping_fee = Math.round(consignment.weight * consignment.weight_fee);
        consignment.total_amount =
            consignment.shipping_fee -
            Math.round((consignment.shipping_fee * consignment.shipping_discount) / 100) +
            (consignment.incurred_fee || 0);
        consignment.outstanding_amount = Math.round(
            consignment.total_amount - (consignment.amount_paid || 0)
        );
    });

    Consignment.afterCreate(async (consignment, options) => {
        const History = sequelize.models.History;
        await History.create(
            {
                consignment_id: consignment.id,
                entity_type: 'consignment',
                new_status: consignment.status,
                status: consignment.status,
                performed_by: 'customer',
                action_time: new Date(),
                note: `Tạo đơn ký gửi ${consignment.id}`,
            },
            { transaction: options.transaction }
        );
    });

    Consignment.beforeUpdate(async (consignment, options) => {
        consignment.shipping_fee = Math.round(consignment.weight * consignment.weight_fee);
        consignment.total_amount =
            consignment.shipping_fee -
            Math.round((consignment.shipping_fee * consignment.shipping_discount) / 100) +
            (consignment.incurred_fee || 0);
        consignment.outstanding_amount = Math.round(
            consignment.total_amount - (consignment.amount_paid || 0)
        );

        const amountPaid = consignment.amount_paid || 0;
        const totalAmount = consignment.total_amount || 0;
        if (amountPaid <= 0) {
            consignment.payment_status = 'unpaid';
        } else if (amountPaid >= totalAmount) {
            consignment.payment_status = 'paid';
        } else {
            consignment.payment_status = 'partial_paid';
        }
    });

    Consignment.afterUpdate(async (consignment, options) => {
        const History = sequelize.models.History;
        const DeliveryNote = sequelize.models.DeliveryNote;
        const Employee = sequelize.models.Employee;

        if (consignment._previousDataValues.status !== consignment.status) {
            const Warehouse = sequelize.models.Warehouse;
            const employeeId = options?.user?.id || null;
            let employeeName = null;

            if (employeeId) {
                const employee = await Employee.findByPk(employeeId);
                employeeName = employee?.name || null;
            }

            // Tạo note với thông tin kho
            let note = '';

            if (consignment.current_warehouse_id) {
                const warehouse = await Warehouse.findByPk(consignment.current_warehouse_id);
                note = warehouse ? `Nhập kho ${warehouse.name}` : 'Nhập kho';
            } else {
                // Các trạng thái khác
                const statusLabels = {
                    shop_shipping: 'Shop đang giao',
                    in_transit: 'Đang vận chuyển',
                    waiting_export: 'Chờ xuất kho',
                    exported: 'Đã xuất kho',
                    cancelled: 'Đã hủy',
                };
                note = statusLabels[consignment.status] || consignment.status;
            }

            await History.create(
                {
                    consignment_id: consignment.id,
                    entity_type: 'consignment',
                    previous_status: consignment._previousDataValues.status,
                    new_status: consignment.status,
                    status: consignment.status,
                    employee_id: employeeId,
                    employee_name: employeeName,
                    performed_by: employeeId ? 'employee' : 'system',
                    action_time: new Date(),
                    note,
                    metadata: {
                        previous_warehouse_id: consignment._previousDataValues.current_warehouse_id,
                        current_warehouse_id: consignment.current_warehouse_id,
                    },
                },
                { transaction: options.transaction }
            );
        }

        if (
            consignment.delivery_id &&
            consignment._previousDataValues.outstanding_amount !== consignment.outstanding_amount
        ) {
            const delivery = await DeliveryNote.findOne({
                where: { id: consignment.delivery_id },
                include: [{ model: Consignment, as: 'consignments' }],
                transaction: options.transaction,
            });

            if (delivery) {
                const consignmentsTotal = delivery.consignments.reduce(
                    (acc, cur) => acc + Number(cur.total_amount || 0),
                    0
                );
                const consignmentsAmountPaid = delivery.consignments.reduce(
                    (acc, cur) => acc + Number(cur.amount_paid || 0),
                    0
                );
                const consignmentsOutstanding = delivery.consignments.reduce(
                    (acc, cur) => acc + Number(cur.outstanding_amount || 0),
                    0
                );
                const incurredFee = Number(delivery.incurred_fee || 0);

                delivery.total_amount = consignmentsTotal + incurredFee;
                delivery.amount_paid = consignmentsAmountPaid;
                // outstanding = còn nợ đơn ký gửi + phí phát sinh (chưa thanh toán)
                delivery.outstanding_amount = consignmentsOutstanding + incurredFee;

                await delivery.save({ transaction: options.transaction });
            }
        }
    });

    return Consignment;
};
