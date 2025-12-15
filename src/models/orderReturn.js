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
            // Liên kết đơn hàng gốc (có thể null nếu là consignment)
            OrderReturn.belongsTo(models.Order, {
                foreignKey: 'order_id',
                as: 'order',
            });

            // Liên kết đơn ký gửi (có thể null nếu là order)
            OrderReturn.belongsTo(models.Consignment, {
                foreignKey: 'consignment_id',
                as: 'consignment',
            });

            // Liên kết khiếu nại
            OrderReturn.belongsTo(models.Complaint, {
                foreignKey: 'complaint_id',
                as: 'complaint',
            });

            // Kho nhận hàng trả
            OrderReturn.belongsTo(models.Warehouse, {
                foreignKey: 'warehouse_id',
                as: 'warehouse',
            });

            // Nhân viên tạo đơn
            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'created_by',
                as: 'creator',
            });

            // Nhân viên kiểm tra hàng
            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'inspected_by',
                as: 'inspector',
            });

            // Nhân viên hoàn tiền
            OrderReturn.belongsTo(models.Employee, {
                foreignKey: 'refunded_by',
                as: 'refunder',
            });

            // Liên kết với BOLs (mã vận đơn)
            OrderReturn.hasMany(models.BOL, {
                foreignKey: 'return_id',
                as: 'bols',
            });

            // Liên kết với Histories (lịch sử)
            OrderReturn.hasMany(models.History, {
                foreignKey: 'return_id',
                as: 'histories',
            });

            // Liên kết với Transactions (giao dịch hoàn tiền)
            OrderReturn.hasMany(models.Transaction, {
                foreignKey: 'return_id',
                as: 'transactions',
            });
        }
    }

    OrderReturn.init(
        {
            // Mã đơn hoàn/trả dạng THxxxx
            id: {
                type: DataTypes.STRING(20),
                primaryKey: true,
                comment: 'Mã đơn hoàn/trả hàng: TH0001',
            },
            // ═══════════════════════════════════════════════════════════════
            // LIÊN KẾT ĐỐI TƯỢNG (chỉ 1 trong 2 field này có giá trị)
            // ═══════════════════════════════════════════════════════════════

            // Liên kết đơn hàng gốc (null nếu là consignment)
            order_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'orders',
                    key: 'id',
                },
                onDelete: 'CASCADE',
                comment: 'Đơn hàng gốc (null nếu là đơn ký gửi)',
            },
            // Liên kết đơn ký gửi (null nếu là order)
            consignment_id: {
                type: DataTypes.STRING,
                allowNull: true,
                references: {
                    model: 'consignments',
                    key: 'id',
                },
                onDelete: 'CASCADE',
                comment: 'Đơn ký gửi (null nếu là đơn đặt hàng)',
            },
            // Loại đối tượng liên kết
            entity_type: {
                type: DataTypes.ENUM(...ORDER_RETURN_ENTITY_TYPE_VALUES),
                allowNull: false,
                defaultValue: 'order',
                comment: 'Loại đối tượng: order = đơn đặt hàng, consignment = đơn ký gửi',
            },
            // Liên kết khiếu nại
            complaint_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'complaints',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Khiếu nại liên quan (nếu có)',
            },

            // ═══════════════════════════════════════════════════════════════
            // LOẠI QUY TRÌNH
            // ═══════════════════════════════════════════════════════════════

            type: {
                type: DataTypes.ENUM(...ORDER_RETURN_TYPE_VALUES),
                allowNull: false,
                defaultValue: 'refund_only',
                comment: 'refund_only = chỉ hoàn tiền, return_refund = trả hàng + hoàn tiền',
            },

            // ═══════════════════════════════════════════════════════════════
            // THÔNG TIN HOÀN TIỀN
            // ═══════════════════════════════════════════════════════════════

            refund_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
                comment: 'Số tiền cần hoàn',
            },
            refunded_amount: {
                type: DataTypes.DECIMAL(15, 0),
                allowNull: false,
                defaultValue: 0,
                comment: 'Số tiền đã hoàn (cộng vào balance)',
            },
            refund_status: {
                type: DataTypes.ENUM(...REFUND_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'pending',
                comment: 'Trạng thái hoàn tiền',
            },
            refunded_at: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Thời gian hoàn tiền',
            },
            refunded_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Nhân viên thực hiện hoàn tiền',
            },

            // ═══════════════════════════════════════════════════════════════
            // THÔNG TIN TRẢ HÀNG (chỉ dùng khi type = return_refund)
            // ═══════════════════════════════════════════════════════════════

            return_status: {
                type: DataTypes.ENUM(...RETURN_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'not_required',
                comment: 'Trạng thái trả hàng',
            },
            shipping_carrier: {
                type: DataTypes.ENUM(...SHIPPING_CARRIER_VALUES),
                allowNull: true,
                comment: 'Kênh vận chuyển',
            },
            pickup_address: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Địa chỉ lấy hàng',
            },
            pickup_contact_name: {
                type: DataTypes.STRING(100),
                allowNull: true,
                comment: 'Tên người liên hệ',
            },
            pickup_contact_phone: {
                type: DataTypes.STRING(20),
                allowNull: true,
                comment: 'SĐT liên hệ',
            },
            warehouse_id: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'warehouses',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Kho nhận hàng trả (kho đích)',
            },
            received_at: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Thời gian kho nhận hàng',
            },

            // ═══════════════════════════════════════════════════════════════
            // KIỂM TRA HÀNG (chỉ dùng khi type = return_refund)
            // ═══════════════════════════════════════════════════════════════

            inspection_status: {
                type: DataTypes.ENUM(...INSPECTION_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'not_required',
                comment: 'Kết quả kiểm tra hàng',
            },
            inspection_note: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú kiểm tra',
            },
            inspected_by: {
                type: DataTypes.INTEGER,
                allowNull: true,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'SET NULL',
                comment: 'Nhân viên kiểm tra',
            },
            inspected_at: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Thời gian kiểm tra',
            },

            // ═══════════════════════════════════════════════════════════════
            // TRẠNG THÁI TỔNG THỂ
            // ═══════════════════════════════════════════════════════════════

            status: {
                type: DataTypes.ENUM(...ORDER_RETURN_STATUS_VALUES),
                allowNull: false,
                defaultValue: 'pending',
                comment: 'Trạng thái tổng thể',
            },

            // ═══════════════════════════════════════════════════════════════
            // GHI CHÚ
            // ═══════════════════════════════════════════════════════════════

            reason: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Lý do hoàn/trả hàng',
            },
            customer_note: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú của khách hàng',
            },
            staff_note: {
                type: DataTypes.TEXT,
                allowNull: true,
                comment: 'Ghi chú của nhân viên',
            },

            // ═══════════════════════════════════════════════════════════════
            // NGƯỜI TẠO & THỜI GIAN
            // ═══════════════════════════════════════════════════════════════

            created_by: {
                type: DataTypes.INTEGER,
                allowNull: false,
                references: {
                    model: 'employees',
                    key: 'id',
                },
                onDelete: 'RESTRICT',
                comment: 'NV tạo đơn',
            },
            completed_at: {
                type: DataTypes.DATE,
                allowNull: true,
                comment: 'Thời gian hoàn tất',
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

    // Hook: Auto generate id (THxxxx) và set default status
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

        // Auto detect entity_type dựa trên order_id hoặc consignment_id
        if (orderReturn.consignment_id && !orderReturn.order_id) {
            orderReturn.entity_type = 'consignment';
            // Consignment chỉ có refund_only, không có trả hàng
            orderReturn.type = 'refund_only';
        } else {
            orderReturn.entity_type = 'order';
        }

        // Set return_status và inspection_status dựa trên type
        if (orderReturn.type === 'refund_only') {
            orderReturn.return_status = 'not_required';
            orderReturn.inspection_status = 'not_required';
        } else {
            orderReturn.return_status = 'pending';
            orderReturn.inspection_status = 'pending';
        }
    });

    // Mapping trạng thái sang tiếng Việt
    const statusLabels = {
        // Order return status
        pending: 'Chờ xử lý',
        processing: 'Đang xử lý',
        completed: 'Hoàn tất',
        cancelled: 'Đã hủy',
        // Return status
        not_required: 'Không yêu cầu',
        shipping: 'Đang gửi trả',
        received: 'Đã nhận hàng',
        inspecting: 'Đang kiểm tra',
        inspection_done: 'Đã kiểm tra',
        // Refund status
        refunded: 'Đã hoàn tiền',
        partial_refunded: 'Hoàn tiền một phần',
        // Inspection status
        accepted: 'Chấp nhận',
        partial_accepted: 'Chấp nhận một phần',
        rejected: 'Từ chối',
    };

    const getStatusLabel = (status) => statusLabels[status] || status;

    // Hook: Tạo history khi tạo đơn mới
    OrderReturn.afterCreate(async (orderReturn, options) => {
        const History = sequelize.models.History;
        const Employee = sequelize.models.Employee;

        // Lấy thông tin nhân viên để snapshot
        let employeeName = null;
        if (orderReturn.created_by) {
            const employee = await Employee.findByPk(orderReturn.created_by);
            employeeName = employee?.name || null;
        }

        await History.create(
            {
                // Liên kết đối tượng - chỉ cần return_id
                return_id: orderReturn.id,
                entity_type: 'return',

                // Trạng thái
                new_status: 'pending',

                // Người thực hiện
                employee_id: orderReturn.created_by,
                employee_name: employeeName,
                performed_by: 'employee',

                // Thông tin bổ sung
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

    // Hook: Tạo history khi status thay đổi
    OrderReturn.afterUpdate(async (orderReturn, options) => {
        const History = sequelize.models.History;
        const Employee = sequelize.models.Employee;
        const previousData = orderReturn._previousDataValues;

        // Lấy thông tin nhân viên để snapshot
        const employeeId = options.user?.id || null;
        let employeeName = null;
        if (employeeId) {
            const employee = await Employee.findByPk(employeeId);
            employeeName = employee?.name || null;
        }

        // Base history data - chỉ liên kết với return_id, không cần order_id hay consignment_id
        const baseHistoryData = {
            return_id: orderReturn.id,
            entity_type: 'return',
            employee_id: employeeId,
            employee_name: employeeName,
            performed_by: 'employee',
            action_time: new Date(),
        };

        // Nếu status thay đổi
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

        // Nếu return_status thay đổi (cho return_refund)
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

        // Nếu refund_status thay đổi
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
    });

    return OrderReturn;
};
