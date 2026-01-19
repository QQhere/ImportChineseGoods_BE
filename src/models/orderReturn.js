const { Model, DataTypes } = require('sequelize');
const {
    ORDER_RETURN_TYPE_VALUES,
    ORDER_RETURN_ENTITY_TYPE_VALUES,
    REFUND_STATUS_VALUES,
    RETURN_STATUS_VALUES,
    INSPECTION_STATUS_VALUES,
    SHIPPING_CARRIER_VALUES,
    ORDER_RETURN_STATUS_VALUES,
} = require('../constants/enums');

module.exports = (sequelize) => {
    class OrderReturn extends Model {
        static associate(models) {
            OrderReturn.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            OrderReturn.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            OrderReturn.belongsTo(models.Complaint, {
                foreignKey: 'complaint_id',
                as: 'complaint',
            });

            OrderReturn.belongsTo(models.Warehouse, {
                foreignKey: 'warehouse_id',
                as: 'warehouse',
            });

            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'created_by',
                as: 'creator',
            });

            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'inspected_by',
                as: 'inspector',
            });

            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'refunded_by',
                as: 'refunder',
            });

            OrderReturn.hasMany(models.BOL, {
                foreignKey: 'return_id',
                as: 'bols',
            });

            OrderReturn.hasMany(models.History, {
                foreignKey: 'return_id',
                as: 'histories',
            });

            OrderReturn.hasMany(models.Transaction, {
                foreignKey: 'return_id',
                as: 'transactions',
            });
        }
    }

    OrderReturn.init(
        {
            id: {
                type: DataTypes.STRING(20),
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
            entity_type: {
                type: DataTypes.ENUM(...ORDER_RETURN_ENTITY_TYPE_VALUES),
                allowNull: false,
                defaultValue: 'order',
            },
            complaint_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'complaints',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            type: {
                type: DataTypes.ENUM(...ORDER_RETURN_TYPE_VALUES),
                allowNull: false,
                defaultValue: 'refund_only',
            },

            refund_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
            },
            refunded_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
            },
            refund_status: {
                type: DataTypes.ENUM(...REFUND_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'pending',
            },
            refunded_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
            refunded_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },

            return_status: {
                type: DataTypes.ENUM(...RETURN_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'not_required',
            },
            shipping_carrier: {
                type: DataTypes.ENUM(...SHIPPING_CARRIER_VALUES),
                allowNull: true,
            },
            pickup_address: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            pickup_contact_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
            },
            pickup_contact_phone: {
                type: DataTypes.STRING(20),
                allowNull: true,
            },
            warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            received_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            inspection_status: {
                type: DataTypes.ENUM(...INSPECTION_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'not_required',
            },
            inspection_note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            inspection_images: {
                type: DataTypes.JSON,
                allowNull: true,
                defaultValue: [],
            },
            inspected_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
            },
            inspected_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },

            status: {
                type: DataTypes.ENUM(...ORDER_RETURN_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'pending',
            },

            reason: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            customer_note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },
            staff_note: {
                type: DataTypes.TEXT,
                allowNull: true,
            },

            created_by: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'RESTRICT',
            },
            completed_at: {
                type: DataTypes.DATE,
                allowNull: true,
            },
        },
        {
            timestamps: true,
            createdAt: 'create_at',
            updatedAt: 'update_at',
            tableName: 'order_returns',
            modelName: 'OrderReturn',
            sequelize,
        }
    );

    OrderReturn.beforeCreate(async (orderReturn) => {
        if (!orderReturn.id) {
            const lastReturn = await OrderReturn.findOne({
                order: [['create_at', 'DESC']],
            });
            let nextNumber = 1;
            if (lastReturn && lastReturn.id) {
                const currentNumber = parseInt(lastReturn.id.replace('TH', ''), 10);
                nextNumber = currentNumber + 1;
            }
            orderReturn.id = `TH${String(nextNumber).padStart(4, '0')}`;
        }

        if (orderReturn.consignment_id && !orderReturn.order_id) {
            orderReturn.entity_type = 'consignment';
            orderReturn.type = 'refund_only';
        } else {
            orderReturn.entity_type = 'order';
        }
        if (orderReturn.type === 'refund_only') {
            orderReturn.return_status = 'not_required';
            orderReturn.inspection_status = 'not_required';
        } else {
            orderReturn.return_status = 'pending';
            orderReturn.inspection_status = 'pending';
        }
    });

    const statusLabels = {
        pending: 'Chờ xử lý',
        processing: 'Đang xử lý',
        completed: 'Hoàn tất',
        cancelled: 'Đã hủy',
        not_required: 'Không yêu cầu',
        shipping: 'Đang gửi trả',
        received: 'Đã nhận hàng',
        inspecting: 'Đang kiểm tra',
        inspection_done: 'Đã kiểm tra',
        refunded: 'Đã hoàn tiền',
        partial_refunded: 'Hoàn tiền một phần',
        accepted: 'Chấp nhận',
        partial_accepted: 'Chấp nhận một phần',
        rejected: 'Từ chối',
    };

    const getStatusLabel = (status) => statusLabels[status] || status;
    OrderReturn.afterCreate(async (orderReturn, options) => {
        const History = sequelize.models.History;
        const Employee = sequelize.models.Employee;

        let employeeName = null;
        if (orderReturn.created_by) {
            const employee = await Employee.findByPk(orderReturn.created_by);
            employeeName = employee?.name || null;
        }

        await History.create(
            {
                return_id: orderReturn.id,
                entity_type: 'return',
                new_status: 'pending',
                employee_id: orderReturn.created_by,
                employee_name: employeeName,
                performed_by: 'employee',
                amount: orderReturn.refund_amount,
                metadata: {
                    type: orderReturn.type,
                    entity_type: orderReturn.entity_type,
                },
                note: `Tạo đơn ${orderReturn.type === 'refund_only' ? 'hoàn tiền' : 'trả hàng và hoàn tiền'}`,
                action_time: new Date(),
            },
            { transaction: options.transaction }
        );
    });
    OrderReturn.afterUpdate(async (orderReturn, options) => {
        const History = sequelize.models.History;
        const Employee = sequelize.models.Employee;
        const previousData = orderReturn._previousDataValues;

        const employeeId = options.user?.id || null;
        let employeeName = null;
        if (employeeId) {
            const employee = await Employee.findByPk(employeeId);
            employeeName = employee?.name || null;
        }

        const baseHistoryData = {
            return_id: orderReturn.id,
            entity_type: 'return',
            employee_id: employeeId,
            employee_name: employeeName,
            performed_by: 'employee',
            action_time: new Date(),
        };

        if (previousData.status !== orderReturn.status) {
            await History.create(
                {
                    ...baseHistoryData,
                    previous_status: previousData.status,
                    new_status: orderReturn.status,
                    metadata: {
                        type: orderReturn.type,
                    },
                    note: `Cập nhật trạng thái: ${getStatusLabel(orderReturn.status)}`,
                },
                { transaction: options.transaction }
            );
        }

        if (
            previousData.return_status !== orderReturn.return_status &&
            orderReturn.return_status !== 'not_required'
        ) {
            await History.create(
                {
                    ...baseHistoryData,
                    previous_status: previousData.return_status,
                    new_status: orderReturn.return_status,
                    metadata: {
                        status_type: 'return_status',
                    },
                    note: `Cập nhật trả hàng: ${getStatusLabel(orderReturn.return_status)}`,
                },
                { transaction: options.transaction }
            );
        }

        if (previousData.refund_status !== orderReturn.refund_status) {
            const refundedAmount = parseInt(orderReturn.refunded_amount || 0, 10);
            const formattedAmount = refundedAmount.toLocaleString('vi-VN');

            await History.create(
                {
                    ...baseHistoryData,
                    previous_status: previousData.refund_status,
                    new_status: orderReturn.refund_status,
                    amount: orderReturn.refunded_amount,
                    metadata: {
                        status_type: 'refund_status',
                        refund_amount: orderReturn.refund_amount,
                        refunded_amount: orderReturn.refunded_amount,
                    },
                    note: `${getStatusLabel(orderReturn.refund_status)} - Số tiền: ${formattedAmount}đ`,
                },
                { transaction: options.transaction }
            );
        }

        // Track info changes (pickup_address, pickup_contact_name, pickup_contact_phone, staff_note, customer_note, reason)
        const trackedFields = {
            pickup_address: 'Địa chỉ lấy hàng',
            pickup_contact_name: 'Người liên hệ',
            pickup_contact_phone: 'SĐT liên hệ',
            staff_note: 'Ghi chú nhân viên',
            customer_note: 'Ghi chú khách hàng',
            reason: 'Lý do',
        };

        const changedFields = [];
        for (const [field, label] of Object.entries(trackedFields)) {
            if (previousData[field] !== orderReturn[field]) {
                changedFields.push(label);
            }
        }

        if (changedFields.length > 0 && !options.skipInfoChangeHistory) {
            await History.create(
                {
                    ...baseHistoryData,
                    metadata: {
                        changed_fields: changedFields,
                        changes: Object.fromEntries(
                            Object.entries(trackedFields)
                                .filter(([field]) => previousData[field] !== orderReturn[field])
                                .map(([field, label]) => [
                                    field,
                                    { old: previousData[field], new: orderReturn[field] },
                                ])
                        ),
                    },
                    note: `Cập nhật thông tin đơn: ${changedFields.join(', ')}`,
                },
                { transaction: options.transaction }
            );
        }
    });

    return OrderReturn;
};
