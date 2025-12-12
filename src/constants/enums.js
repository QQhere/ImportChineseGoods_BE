/**
 * Database ENUM Values
 * Tất cả các giá trị ENUM được sử dụng trong database
 */

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS - Trạng thái đơn hàng
// ═══════════════════════════════════════════════════════════════
const ORDER_STATUS = {
    WAITING_DEPOSIT: 'waiting_deposit',
    DEPOSITED: 'deposited',
    ORDERING: 'ordering',
    ORDERED: 'ordered',
    SHOP_SHIPPING: 'shop_shipping',
    SOURCE_WAREHOUSE_RECEIVED: 'source_warehouse_received',
    IN_TRANSIT: 'in_transit',
    DESTINATION_WAREHOUSE_RECEIVED: 'destination_warehouse_received',
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    CANCELLED: 'cancelled',
};

const ORDER_STATUS_VALUES = Object.values(ORDER_STATUS);

// ═══════════════════════════════════════════════════════════════
// CONSIGNMENT STATUS - Trạng thái đơn ký gửi
// ═══════════════════════════════════════════════════════════════
const CONSIGNMENT_STATUS = {
    SHOP_SHIPPING: 'shop_shipping',
    SOURCE_WAREHOUSE_RECEIVED: 'source_warehouse_received',
    IN_TRANSIT: 'in_transit',
    DESTINATION_WAREHOUSE_RECEIVED: 'destination_warehouse_received',
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    CANCELLED: 'cancelled',
};

const CONSIGNMENT_STATUS_VALUES = Object.values(CONSIGNMENT_STATUS);

// ═══════════════════════════════════════════════════════════════
// BOL STATUS - Trạng thái mã vận đơn
// ═══════════════════════════════════════════════════════════════
const BOL_STATUS = {
    SHOP_SHIPPING: 'shop_shipping',
    SOURCE_WAREHOUSE_RECEIVED: 'source_warehouse_received',
    IN_TRANSIT: 'in_transit',
    DESTINATION_WAREHOUSE_RECEIVED: 'destination_warehouse_received',
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    CANCELLED: 'cancelled',
};

const BOL_STATUS_VALUES = Object.values(BOL_STATUS);

// ═══════════════════════════════════════════════════════════════
// PAYMENT STATUS - Trạng thái thanh toán
// ═══════════════════════════════════════════════════════════════
const PAYMENT_STATUS = {
    UNPAID: 'unpaid',
    PARTIAL_PAID: 'partial_paid',
    PAID: 'paid',
};

const PAYMENT_STATUS_VALUES = Object.values(PAYMENT_STATUS);

// ═══════════════════════════════════════════════════════════════
// TRANSACTION TYPE - Loại giao dịch
// ═══════════════════════════════════════════════════════════════
const TRANSACTION_TYPE = {
    RECEIPT: 'receipt', // Phiếu thu
    PAYMENT: 'payment', // Phiếu chi
};

const TRANSACTION_TYPE_VALUES = Object.values(TRANSACTION_TYPE);

// ═══════════════════════════════════════════════════════════════
// TRANSACTION CATEGORY - Danh mục giao dịch
// ═══════════════════════════════════════════════════════════════
const TRANSACTION_CATEGORY = {
    // Phiếu thu (receipt)
    PAYMENT: 'payment', // Thanh toán (đặt cọc, thanh toán đơn hàng, ký gửi)
    DEPOSIT: 'deposit', // Nạp tiền
    OTHER_INCOME: 'other_income', // Thu nhập khác
    // Phiếu chi (payment)
    REFUND: 'refund', // Hoàn tiền
    COMPENSATION: 'compensation', // Bồi thường
    WITHDRAW: 'withdraw', // Rút tiền
    LABOR_COST: 'labor_cost', // Chi phí nhân công
    OPERATION_COST: 'operation_cost', // Chi phí vận hành
    OTHER_EXPENSE: 'other_expense', // Chi phí khác
};

const TRANSACTION_CATEGORY_VALUES = Object.values(TRANSACTION_CATEGORY);

// Phiếu thu categories
const RECEIPT_CATEGORIES = [
    TRANSACTION_CATEGORY.PAYMENT,
    TRANSACTION_CATEGORY.DEPOSIT,
    TRANSACTION_CATEGORY.OTHER_INCOME,
];

// Phiếu chi categories
const PAYMENT_CATEGORIES = [
    TRANSACTION_CATEGORY.REFUND,
    TRANSACTION_CATEGORY.COMPENSATION,
    TRANSACTION_CATEGORY.WITHDRAW,
    TRANSACTION_CATEGORY.LABOR_COST,
    TRANSACTION_CATEGORY.OPERATION_COST,
    TRANSACTION_CATEGORY.OTHER_EXPENSE,
];

// ═══════════════════════════════════════════════════════════════
// TRANSACTION STATUS - Trạng thái giao dịch
// ═══════════════════════════════════════════════════════════════
const TRANSACTION_STATUS = {
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const TRANSACTION_STATUS_VALUES = Object.values(TRANSACTION_STATUS);

// ═══════════════════════════════════════════════════════════════
// DELIVERY NOTE STATUS - Trạng thái phiếu xuất kho
// ═══════════════════════════════════════════════════════════════
const DELIVERY_NOTE_STATUS = {
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    CANCELLED: 'cancelled',
};

const DELIVERY_NOTE_STATUS_VALUES = Object.values(DELIVERY_NOTE_STATUS);

// ═══════════════════════════════════════════════════════════════
// DELIVERY NOTE TYPE - Loại phiếu xuất kho
// ═══════════════════════════════════════════════════════════════
const DELIVERY_NOTE_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
};

const DELIVERY_NOTE_TYPE_VALUES = Object.values(DELIVERY_NOTE_TYPE);

// ═══════════════════════════════════════════════════════════════
// COMPLAINT TYPE - Loại khiếu nại
// ═══════════════════════════════════════════════════════════════
const COMPLAINT_TYPE = {
    INCORRECT_DEDUCTION: 'incorrect_deduction', // Trừ tiền sai
    DELAYED_ORDER_PROCESSING: 'delayed_order_processing', // Xử lý đơn chậm
    POOR_STAFF_ATTITUDE: 'poor_staff_attitude', // Thái độ nhân viên
    DAMAGED_ITEM: 'damaged_item', // Hàng hỏng
    REFUND_NOT_RECEIVED: 'refund_not_received', // Chưa nhận hoàn tiền
    INCORRECT_ORDER_AMOUNT: 'incorrect_order_amount', // Sai số tiền đơn
    WRONG_ITEM: 'wrong_item', // Giao sai hàng
    MISSING_ITEM: 'missing_item', // Thiếu hàng
};

const COMPLAINT_TYPE_VALUES = Object.values(COMPLAINT_TYPE);

// ═══════════════════════════════════════════════════════════════
// COMPLAINT STATUS - Trạng thái khiếu nại
// ═══════════════════════════════════════════════════════════════
const COMPLAINT_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const COMPLAINT_STATUS_VALUES = Object.values(COMPLAINT_STATUS);

// ═══════════════════════════════════════════════════════════════
// ORDER RETURN TYPE - Loại đơn hoàn/trả
// ═══════════════════════════════════════════════════════════════
const ORDER_RETURN_TYPE = {
    REFUND_ONLY: 'refund_only', // Chỉ hoàn tiền
    RETURN_REFUND: 'return_refund', // Trả hàng + hoàn tiền
};

const ORDER_RETURN_TYPE_VALUES = Object.values(ORDER_RETURN_TYPE);

// ═══════════════════════════════════════════════════════════════
// ORDER RETURN ENTITY TYPE - Loại đối tượng đơn hoàn/trả
// ═══════════════════════════════════════════════════════════════
const ORDER_RETURN_ENTITY_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
};

const ORDER_RETURN_ENTITY_TYPE_VALUES = Object.values(ORDER_RETURN_ENTITY_TYPE);

// ═══════════════════════════════════════════════════════════════
// REFUND STATUS - Trạng thái hoàn tiền
// ═══════════════════════════════════════════════════════════════
const REFUND_STATUS = {
    PENDING: 'pending',
    PARTIAL_REFUNDED: 'partial_refunded',
    REFUNDED: 'refunded',
    CANCELLED: 'cancelled',
};

const REFUND_STATUS_VALUES = Object.values(REFUND_STATUS);

// ═══════════════════════════════════════════════════════════════
// RETURN STATUS - Trạng thái trả hàng
// ═══════════════════════════════════════════════════════════════
const RETURN_STATUS = {
    NOT_REQUIRED: 'not_required', // Không cần trả hàng
    PENDING: 'pending', // Chờ khách gửi hàng
    SHIPPING: 'shipping', // Hàng đang trên đường về kho
    RECEIVED: 'received', // Kho đã nhận hàng
    INSPECTING: 'inspecting', // Đang kiểm tra
    INSPECTION_DONE: 'inspection_done', // Đã kiểm tra xong
};

const RETURN_STATUS_VALUES = Object.values(RETURN_STATUS);

// ═══════════════════════════════════════════════════════════════
// INSPECTION STATUS - Trạng thái kiểm tra hàng
// ═══════════════════════════════════════════════════════════════
const INSPECTION_STATUS = {
    NOT_REQUIRED: 'not_required', // Không cần kiểm tra
    PENDING: 'pending', // Chưa kiểm tra
    ACCEPTED: 'accepted', // Chấp nhận toàn bộ
    PARTIAL_ACCEPTED: 'partial_accepted', // Chấp nhận 1 phần
    REJECTED: 'rejected', // Từ chối
};

const INSPECTION_STATUS_VALUES = Object.values(INSPECTION_STATUS);

// ═══════════════════════════════════════════════════════════════
// SHIPPING CARRIER - Kênh vận chuyển
// ═══════════════════════════════════════════════════════════════
const SHIPPING_CARRIER = {
    GHTK: 'ghtk',
    GHN: 'ghn',
    VIETTEL_POST: 'viettel_post',
    JT_EXPRESS: 'jt_express',
    BEST_EXPRESS: 'best_express',
    OTHER: 'other',
};

const SHIPPING_CARRIER_VALUES = Object.values(SHIPPING_CARRIER);

// ═══════════════════════════════════════════════════════════════
// WAREHOUSE REGION - Khu vực kho
// ═══════════════════════════════════════════════════════════════
const WAREHOUSE_REGION = {
    CHINA: 'china',
    VIETNAM: 'vietnam',
};

const WAREHOUSE_REGION_VALUES = Object.values(WAREHOUSE_REGION);

// ═══════════════════════════════════════════════════════════════
// WAREHOUSE TYPE - Loại kho
// ═══════════════════════════════════════════════════════════════
const WAREHOUSE_TYPE = {
    SOURCE: 'source', // Kho nguồn
    DESTINATION: 'destination', // Kho đích
};

const WAREHOUSE_TYPE_VALUES = Object.values(WAREHOUSE_TYPE);

// ═══════════════════════════════════════════════════════════════
// ORDER RETURN STATUS - Trạng thái đơn hoàn/trả (tổng thể)
// ═══════════════════════════════════════════════════════════════
const ORDER_RETURN_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const ORDER_RETURN_STATUS_VALUES = Object.values(ORDER_RETURN_STATUS);

// ═══════════════════════════════════════════════════════════════
// HISTORY ENTITY TYPE - Loại đối tượng trong lịch sử
// ═══════════════════════════════════════════════════════════════
const HISTORY_ENTITY_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
    ANONYMOUS: 'anonymous',
    RETURN: 'return',
    DELIVERY: 'delivery',
    COMPLAINT: 'complaint',
};

const HISTORY_ENTITY_TYPE_VALUES = Object.values(HISTORY_ENTITY_TYPE);

// ═══════════════════════════════════════════════════════════════
// HISTORY ACTOR TYPE - Loại người thực hiện hành động
// ═══════════════════════════════════════════════════════════════
const HISTORY_ACTOR_TYPE = {
    EMPLOYEE: 'employee',
    CUSTOMER: 'customer',
    SYSTEM: 'system',
};

const HISTORY_ACTOR_TYPE_VALUES = Object.values(HISTORY_ACTOR_TYPE);

// ═══════════════════════════════════════════════════════════════
// HISTORY STATUS - Các trạng thái có thể có trong lịch sử
// ═══════════════════════════════════════════════════════════════
const HISTORY_STATUS = {
    // Order statuses
    WAITING_DEPOSIT: 'waiting_deposit',
    DEPOSITED: 'deposited',
    ORDERING: 'ordering',
    ORDERED: 'ordered',
    SHOP_SHIPPING: 'shop_shipping',
    SOURCE_WAREHOUSE_RECEIVED: 'source_warehouse_received',
    IN_TRANSIT: 'in_transit',
    DESTINATION_WAREHOUSE_RECEIVED: 'destination_warehouse_received',
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    // General statuses
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    // Return statuses
    RETURN_PENDING: 'return_pending',
    RETURN_SHIPPING: 'return_shipping',
    RETURN_RECEIVED: 'return_received',
    RETURN_INSPECTING: 'return_inspecting',
    RETURN_INSPECTION_DONE: 'return_inspection_done',
    RETURN_COMPLETED: 'return_completed',
    RETURN_CANCELLED: 'return_cancelled',
    // Refund statuses
    REFUND_PENDING: 'refund_pending',
    REFUND_PARTIAL: 'refund_partial',
    REFUND_COMPLETED: 'refund_completed',
};

const HISTORY_STATUS_VALUES = Object.values(HISTORY_STATUS);

// ═══════════════════════════════════════════════════════════════
// WAREHOUSE TRACKING ACTION - Loại hành động theo dõi kho
// ═══════════════════════════════════════════════════════════════
const WAREHOUSE_TRACKING_ACTION = {
    RECEIVED: 'received',
    SHIPPED: 'shipped',
    TRANSFERRED: 'transferred',
};

const WAREHOUSE_TRACKING_ACTION_VALUES = Object.values(WAREHOUSE_TRACKING_ACTION);

// ═══════════════════════════════════════════════════════════════
// EMPLOYEE ROLE - Vai trò nhân viên
// ═══════════════════════════════════════════════════════════════
const EMPLOYEE_ROLE = {
    ADMIN: 'admin',
    ACCOUNTANT: 'accountant',
    SALES: 'sales',
    ORDER: 'order',
    WAREHOUSE: 'warehouse',
};

const EMPLOYEE_ROLE_VALUES = Object.values(EMPLOYEE_ROLE);

module.exports = {
    // Order
    ORDER_STATUS,
    ORDER_STATUS_VALUES,

    // Consignment
    CONSIGNMENT_STATUS,
    CONSIGNMENT_STATUS_VALUES,

    // BOL
    BOL_STATUS,
    BOL_STATUS_VALUES,

    // Payment Status
    PAYMENT_STATUS,
    PAYMENT_STATUS_VALUES,

    // Transaction
    TRANSACTION_TYPE,
    TRANSACTION_TYPE_VALUES,
    TRANSACTION_CATEGORY,
    TRANSACTION_CATEGORY_VALUES,
    RECEIPT_CATEGORIES,
    PAYMENT_CATEGORIES,
    TRANSACTION_STATUS,
    TRANSACTION_STATUS_VALUES,

    // Delivery Note
    DELIVERY_NOTE_STATUS,
    DELIVERY_NOTE_STATUS_VALUES,
    DELIVERY_NOTE_TYPE,
    DELIVERY_NOTE_TYPE_VALUES,

    // Complaint
    COMPLAINT_TYPE,
    COMPLAINT_TYPE_VALUES,
    COMPLAINT_STATUS,
    COMPLAINT_STATUS_VALUES,

    // Order Return
    ORDER_RETURN_TYPE,
    ORDER_RETURN_TYPE_VALUES,
    ORDER_RETURN_ENTITY_TYPE,
    ORDER_RETURN_ENTITY_TYPE_VALUES,
    REFUND_STATUS,
    REFUND_STATUS_VALUES,
    RETURN_STATUS,
    RETURN_STATUS_VALUES,
    INSPECTION_STATUS,
    INSPECTION_STATUS_VALUES,
    SHIPPING_CARRIER,
    SHIPPING_CARRIER_VALUES,

    // Warehouse
    WAREHOUSE_REGION,
    WAREHOUSE_REGION_VALUES,
    WAREHOUSE_TYPE,
    WAREHOUSE_TYPE_VALUES,

    // Order Return Status
    ORDER_RETURN_STATUS,
    ORDER_RETURN_STATUS_VALUES,

    // History
    HISTORY_ENTITY_TYPE,
    HISTORY_ENTITY_TYPE_VALUES,
    HISTORY_ACTOR_TYPE,
    HISTORY_ACTOR_TYPE_VALUES,
    HISTORY_STATUS,
    HISTORY_STATUS_VALUES,

    // Warehouse Tracking
    WAREHOUSE_TRACKING_ACTION,
    WAREHOUSE_TRACKING_ACTION_VALUES,

    // Employee
    EMPLOYEE_ROLE,
    EMPLOYEE_ROLE_VALUES,
};
