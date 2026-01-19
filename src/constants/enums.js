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

const PAYMENT_STATUS = {
    UNPAID: 'unpaid',
    PARTIAL_PAID: 'partial_paid',
    PAID: 'paid',
};

const PAYMENT_STATUS_VALUES = Object.values(PAYMENT_STATUS);

const TRANSACTION_TYPE = {
    RECEIPT: 'receipt',
    PAYMENT: 'payment',
};

const TRANSACTION_TYPE_VALUES = Object.values(TRANSACTION_TYPE);

const PAYMENT_METHOD = {
    BALANCE: 'balance',
    BANK_TRANSFER: 'bank_transfer',
    E_WALLET: 'e_wallet',
    CREDIT_CARD: 'credit_card',
    OTHER: 'other',
};

const PAYMENT_METHOD_VALUES = Object.values(PAYMENT_METHOD);

const TRANSACTION_CATEGORY = {
    PAYMENT: 'payment',
    DEPOSIT: 'deposit',
    OTHER_INCOME: 'other_income',
    REFUND: 'refund',
    COMPENSATION: 'compensation',
    WITHDRAW: 'withdraw',
    LABOR_COST: 'labor_cost',
    OPERATION_COST: 'operation_cost',
    OTHER_EXPENSE: 'other_expense',
};

const TRANSACTION_CATEGORY_VALUES = Object.values(TRANSACTION_CATEGORY);

const RECEIPT_CATEGORIES = [
    TRANSACTION_CATEGORY.PAYMENT,
    TRANSACTION_CATEGORY.DEPOSIT,
    TRANSACTION_CATEGORY.OTHER_INCOME,
];

const PAYMENT_CATEGORIES = [
    TRANSACTION_CATEGORY.REFUND,
    TRANSACTION_CATEGORY.COMPENSATION,
    TRANSACTION_CATEGORY.WITHDRAW,
    TRANSACTION_CATEGORY.LABOR_COST,
    TRANSACTION_CATEGORY.OPERATION_COST,
    TRANSACTION_CATEGORY.OTHER_EXPENSE,
];

const TRANSACTION_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const TRANSACTION_STATUS_VALUES = Object.values(TRANSACTION_STATUS);

const DELIVERY_NOTE_STATUS = {
    WAITING_EXPORT: 'waiting_export',
    EXPORTED: 'exported',
    CANCELLED: 'cancelled',
};

const DELIVERY_NOTE_STATUS_VALUES = Object.values(DELIVERY_NOTE_STATUS);

const DELIVERY_NOTE_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
};

const DELIVERY_NOTE_TYPE_VALUES = Object.values(DELIVERY_NOTE_TYPE);

const COMPLAINT_TYPE = {
    INCORRECT_DEDUCTION: 'incorrect_deduction',
    DELAYED_ORDER_PROCESSING: 'delayed_order_processing',
    POOR_STAFF_ATTITUDE: 'poor_staff_attitude',
    DAMAGED_ITEM: 'damaged_item',
    REFUND_NOT_RECEIVED: 'refund_not_received',
    INCORRECT_ORDER_AMOUNT: 'incorrect_order_amount',
    WRONG_ITEM: 'wrong_item',
    MISSING_ITEM: 'missing_item',
};

const COMPLAINT_TYPE_VALUES = Object.values(COMPLAINT_TYPE);

const COMPLAINT_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const COMPLAINT_STATUS_VALUES = Object.values(COMPLAINT_STATUS);

const ORDER_RETURN_TYPE = {
    REFUND_ONLY: 'refund_only',
    RETURN_REFUND: 'return_refund',
};

const ORDER_RETURN_TYPE_VALUES = Object.values(ORDER_RETURN_TYPE);

const ORDER_RETURN_ENTITY_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
};

const ORDER_RETURN_ENTITY_TYPE_VALUES = Object.values(ORDER_RETURN_ENTITY_TYPE);

const REFUND_STATUS = {
    PENDING: 'pending',
    PARTIAL_REFUNDED: 'partial_refunded',
    REFUNDED: 'refunded',
    CANCELLED: 'cancelled',
};

const REFUND_STATUS_VALUES = Object.values(REFUND_STATUS);

const RETURN_STATUS = {
    NOT_REQUIRED: 'not_required',
    PENDING: 'pending',
    SHIPPING: 'shipping',
    RECEIVED: 'received',
    INSPECTING: 'inspecting',
    INSPECTION_DONE: 'inspection_done',
};

const RETURN_STATUS_VALUES = Object.values(RETURN_STATUS);

const INSPECTION_STATUS = {
    NOT_REQUIRED: 'not_required',
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    PARTIAL_ACCEPTED: 'partial_accepted',
    REJECTED: 'rejected',
};

const INSPECTION_STATUS_VALUES = Object.values(INSPECTION_STATUS);

const SHIPPING_CARRIER = {
    GHTK: 'ghtk',
    GHN: 'ghn',
    VIETTEL_POST: 'viettel_post',
    JT_EXPRESS: 'jt_express',
    BEST_EXPRESS: 'best_express',
    OTHER: 'other',
};

const SHIPPING_CARRIER_VALUES = Object.values(SHIPPING_CARRIER);

const WAREHOUSE_REGION = {
    CHINA: 'china',
    VIETNAM: 'vietnam',
};

const WAREHOUSE_REGION_VALUES = Object.values(WAREHOUSE_REGION);

const WAREHOUSE_TYPE = {
    SOURCE: 'source',
    DESTINATION: 'destination',
};

const WAREHOUSE_TYPE_VALUES = Object.values(WAREHOUSE_TYPE);

const ORDER_RETURN_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
};

const ORDER_RETURN_STATUS_VALUES = Object.values(ORDER_RETURN_STATUS);

const HISTORY_ENTITY_TYPE = {
    ORDER: 'order',
    CONSIGNMENT: 'consignment',
    ANONYMOUS: 'anonymous',
    RETURN: 'return',
    DELIVERY: 'delivery',
    COMPLAINT: 'complaint',
};

const HISTORY_ENTITY_TYPE_VALUES = Object.values(HISTORY_ENTITY_TYPE);

const HISTORY_ACTOR_TYPE = {
    EMPLOYEE: 'employee',
    CUSTOMER: 'customer',
    SYSTEM: 'system',
};

const HISTORY_ACTOR_TYPE_VALUES = Object.values(HISTORY_ACTOR_TYPE);

const HISTORY_STATUS = {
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
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    RETURN_PENDING: 'return_pending',
    RETURN_SHIPPING: 'return_shipping',
    RETURN_RECEIVED: 'return_received',
    RETURN_INSPECTING: 'return_inspecting',
    RETURN_INSPECTION_DONE: 'return_inspection_done',
    RETURN_COMPLETED: 'return_completed',
    RETURN_CANCELLED: 'return_cancelled',
    REFUND_PENDING: 'refund_pending',
    REFUND_PARTIAL: 'refund_partial',
    REFUND_COMPLETED: 'refund_completed',
};

const HISTORY_STATUS_VALUES = Object.values(HISTORY_STATUS);

const WAREHOUSE_TRACKING_ACTION = {
    RECEIVED: 'received',
    SHIPPED: 'shipped',
    TRANSFERRED: 'transferred',
};

const WAREHOUSE_TRACKING_ACTION_VALUES = Object.values(WAREHOUSE_TRACKING_ACTION);

const EMPLOYEE_ROLE = {
    ADMIN: 'admin',
    ACCOUNTANT: 'accountant',
    SALES: 'sales',
    ORDER: 'order',
    WAREHOUSE: 'warehouse',
};

const EMPLOYEE_ROLE_VALUES = Object.values(EMPLOYEE_ROLE);

module.exports = {
    ORDER_STATUS,
    ORDER_STATUS_VALUES,

    CONSIGNMENT_STATUS,
    CONSIGNMENT_STATUS_VALUES,

    BOL_STATUS,
    BOL_STATUS_VALUES,

    PAYMENT_STATUS,
    PAYMENT_STATUS_VALUES,

    TRANSACTION_TYPE,
    TRANSACTION_TYPE_VALUES,
    TRANSACTION_CATEGORY,
    TRANSACTION_CATEGORY_VALUES,
    RECEIPT_CATEGORIES,
    PAYMENT_CATEGORIES,
    TRANSACTION_STATUS,
    TRANSACTION_STATUS_VALUES,

    PAYMENT_METHOD,
    PAYMENT_METHOD_VALUES,

    DELIVERY_NOTE_STATUS,
    DELIVERY_NOTE_STATUS_VALUES,
    DELIVERY_NOTE_TYPE,
    DELIVERY_NOTE_TYPE_VALUES,

    COMPLAINT_TYPE,
    COMPLAINT_TYPE_VALUES,
    COMPLAINT_STATUS,
    COMPLAINT_STATUS_VALUES,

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

    WAREHOUSE_REGION,
    WAREHOUSE_REGION_VALUES,
    WAREHOUSE_TYPE,
    WAREHOUSE_TYPE_VALUES,

    ORDER_RETURN_STATUS,
    ORDER_RETURN_STATUS_VALUES,

    HISTORY_ENTITY_TYPE,
    HISTORY_ENTITY_TYPE_VALUES,
    HISTORY_ACTOR_TYPE,
    HISTORY_ACTOR_TYPE_VALUES,
    HISTORY_STATUS,
    HISTORY_STATUS_VALUES,

    WAREHOUSE_TRACKING_ACTION,
    WAREHOUSE_TRACKING_ACTION_VALUES,

    EMPLOYEE_ROLE,
    EMPLOYEE_ROLE_VALUES,
};
