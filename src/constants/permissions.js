/**
 * Permission Constants
 * Định nghĩa tất cả các quyền trong hệ thống
 * Format: PERMISSIONS.MODULE.ACTION
 */

// ═══════════════════════════════════════════════════════════════
// MODULES - Các module trong hệ thống
// ═══════════════════════════════════════════════════════════════
const MODULES = {
    ORDERS: 'orders',
    CONSIGNMENTS: 'consignments',
    CUSTOMERS: 'customers',
    EMPLOYEES: 'employees',
    WAREHOUSE_TQ: 'warehouse_tq',
    WAREHOUSE_VN: 'warehouse_vn',
    DELIVERY: 'delivery',
    TRANSACTIONS: 'transactions',
    COMPLAINTS: 'complaints',
    RETURNS: 'returns',
    STATISTICS: 'statistics',
    PARAMETERS: 'parameters',
    WAREHOUSES: 'warehouses',
};

// ═══════════════════════════════════════════════════════════════
// ACTIONS - Các hành động có thể thực hiện
// ═══════════════════════════════════════════════════════════════
const ACTIONS = {
    VIEW: 'view',
    CREATE: 'create',
    EDIT: 'edit',
    DELETE: 'delete',
    APPROVE: 'approve',
    CANCEL: 'cancel',
    EXPORT: 'export',
};

// ═══════════════════════════════════════════════════════════════
// PERMISSIONS - Tất cả các quyền (Nested Object Format)
// Sử dụng: PERMISSIONS.ORDERS.VIEW, PERMISSIONS.CUSTOMERS.EDIT, etc.
// ═══════════════════════════════════════════════════════════════
const PERMISSIONS = {
    // Đơn đặt hàng
    ORDERS: {
        VIEW: 'orders.view',
        CREATE: 'orders.create',
        EDIT: 'orders.edit',
        DELETE: 'orders.delete',
        APPROVE: 'orders.approve',
        CANCEL: 'orders.cancel',
    },

    // Đơn ký gửi
    CONSIGNMENTS: {
        VIEW: 'consignments.view',
        CREATE: 'consignments.create',
        EDIT: 'consignments.edit',
        DELETE: 'consignments.delete',
        CANCEL: 'consignments.cancel',
    },

    // Khách hàng
    CUSTOMERS: {
        VIEW: 'customers.view',
        CREATE: 'customers.create',
        EDIT: 'customers.edit',
        DELETE: 'customers.delete',
    },

    // Nhân viên
    EMPLOYEES: {
        VIEW: 'employees.view',
        CREATE: 'employees.create',
        EDIT: 'employees.edit',
        DELETE: 'employees.delete',
    },

    // Kho Trung Quốc
    WAREHOUSE_TQ: {
        VIEW: 'warehouse_tq.view',
        CREATE: 'warehouse_tq.create',
        EDIT: 'warehouse_tq.edit',
        DELETE: 'warehouse_tq.delete',
    },

    // Kho Việt Nam
    WAREHOUSE_VN: {
        VIEW: 'warehouse_vn.view',
        CREATE: 'warehouse_vn.create',
        EDIT: 'warehouse_vn.edit',
        DELETE: 'warehouse_vn.delete',
    },

    // Phiếu giao hàng
    DELIVERY: {
        VIEW: 'delivery.view',
        CREATE: 'delivery.create',
        EDIT: 'delivery.edit',
        DELETE: 'delivery.delete',
        EXPORT: 'delivery.export',
    },

    // Giao dịch
    TRANSACTIONS: {
        VIEW: 'transactions.view',
        CREATE: 'transactions.create',
        EDIT: 'transactions.edit',
        DELETE: 'transactions.delete',
        APPROVE: 'transactions.approve',
    },

    // Khiếu nại
    COMPLAINTS: {
        VIEW: 'complaints.view',
        CREATE: 'complaints.create',
        EDIT: 'complaints.edit',
        DELETE: 'complaints.delete',
    },

    // Đơn hoàn trả
    RETURNS: {
        VIEW: 'returns.view',
        CREATE: 'returns.create',
        EDIT: 'returns.edit',
        DELETE: 'returns.delete',
        APPROVE: 'returns.approve',
    },

    // Thống kê
    STATISTICS: {
        VIEW: 'statistics.view',
        EXPORT: 'statistics.export',
    },

    // Tham số hệ thống
    PARAMETERS: {
        VIEW: 'parameters.view',
        EDIT: 'parameters.edit',
    },

    // Quản lý kho
    WAREHOUSES: {
        VIEW: 'warehouses.view',
        CREATE: 'warehouses.create',
        EDIT: 'warehouses.edit',
        DELETE: 'warehouses.delete',
    },
};

// ═══════════════════════════════════════════════════════════════
// Helper function - Lấy tất cả permission values
// ═══════════════════════════════════════════════════════════════
const getAllPermissions = () => {
    const allPermissions = [];
    Object.values(PERMISSIONS).forEach((module) => {
        Object.values(module).forEach((permission) => {
            allPermissions.push(permission);
        });
    });
    return allPermissions;
};

// ═══════════════════════════════════════════════════════════════
// Helper function - Chuyển array permissions thành map
// ═══════════════════════════════════════════════════════════════
const permissionsToMap = (permissionsArray) => {
    const map = {};
    permissionsArray.forEach((permission) => {
        map[permission] = true;
    });
    return map;
};

// ═══════════════════════════════════════════════════════════════
// DEFAULT ROLE PERMISSIONS - Quyền mặc định cho từng role
// ═══════════════════════════════════════════════════════════════
const DEFAULT_ROLE_PERMISSIONS = {
    admin: getAllPermissions(), // Admin có tất cả quyền

    accountant: [
        // Xem hầu hết các module
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CUSTOMERS.VIEW,
        PERMISSIONS.DELIVERY.VIEW,
        // Quản lý giao dịch
        PERMISSIONS.TRANSACTIONS.VIEW,
        PERMISSIONS.TRANSACTIONS.CREATE,
        PERMISSIONS.TRANSACTIONS.EDIT,
        PERMISSIONS.TRANSACTIONS.APPROVE,
        // Thống kê
        PERMISSIONS.STATISTICS.VIEW,
        PERMISSIONS.STATISTICS.EXPORT,
        // Đơn hoàn trả
        PERMISSIONS.RETURNS.VIEW,
        PERMISSIONS.RETURNS.APPROVE,
    ],

    sales: [
        // Khách hàng
        PERMISSIONS.CUSTOMERS.VIEW,
        PERMISSIONS.CUSTOMERS.CREATE,
        PERMISSIONS.CUSTOMERS.EDIT,
        // Đơn hàng
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.ORDERS.CREATE,
        // Đơn ký gửi
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CONSIGNMENTS.CREATE,
        // Khiếu nại
        PERMISSIONS.COMPLAINTS.VIEW,
        // Giao dịch (chỉ xem)
        PERMISSIONS.TRANSACTIONS.VIEW,
    ],

    order: [
        // Đơn hàng
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.ORDERS.CREATE,
        PERMISSIONS.ORDERS.EDIT,
        PERMISSIONS.ORDERS.APPROVE,
        PERMISSIONS.ORDERS.CANCEL,
        // Đơn ký gửi
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CONSIGNMENTS.CREATE,
        PERMISSIONS.CONSIGNMENTS.EDIT,
        PERMISSIONS.CONSIGNMENTS.CANCEL,
        // Khách hàng (chỉ xem)
        PERMISSIONS.CUSTOMERS.VIEW,
        // Đơn hoàn trả
        PERMISSIONS.RETURNS.VIEW,
        PERMISSIONS.RETURNS.CREATE,
        PERMISSIONS.RETURNS.EDIT,
    ],

    warehouse: [
        // Kho TQ
        PERMISSIONS.WAREHOUSE_TQ.VIEW,
        PERMISSIONS.WAREHOUSE_TQ.CREATE,
        PERMISSIONS.WAREHOUSE_TQ.EDIT,
        // Kho VN
        PERMISSIONS.WAREHOUSE_VN.VIEW,
        PERMISSIONS.WAREHOUSE_VN.CREATE,
        PERMISSIONS.WAREHOUSE_VN.EDIT,
        // Phiếu giao hàng
        PERMISSIONS.DELIVERY.VIEW,
        PERMISSIONS.DELIVERY.CREATE,
        PERMISSIONS.DELIVERY.EDIT,
        PERMISSIONS.DELIVERY.EXPORT,
        // Đơn hàng (chỉ xem)
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        // Quản lý kho
        PERMISSIONS.WAREHOUSES.VIEW,
    ],
};

// ═══════════════════════════════════════════════════════════════
// PERMISSION METADATA - Thông tin mô tả permissions
// ═══════════════════════════════════════════════════════════════
const PERMISSION_METADATA = {
    [MODULES.ORDERS]: {
        name: 'Đơn đặt hàng',
        icon: 'ShoppingCartOutlined',
        actions: [
            ACTIONS.VIEW,
            ACTIONS.CREATE,
            ACTIONS.EDIT,
            ACTIONS.DELETE,
            ACTIONS.APPROVE,
            ACTIONS.CANCEL,
        ],
    },
    [MODULES.CONSIGNMENTS]: {
        name: 'Đơn ký gửi',
        icon: 'InboxOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE, ACTIONS.CANCEL],
    },
    [MODULES.CUSTOMERS]: {
        name: 'Khách hàng',
        icon: 'UserOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
    [MODULES.EMPLOYEES]: {
        name: 'Nhân viên',
        icon: 'TeamOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
    [MODULES.WAREHOUSE_TQ]: {
        name: 'Kho Trung Quốc',
        icon: 'HomeOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
    [MODULES.WAREHOUSE_VN]: {
        name: 'Kho Việt Nam',
        icon: 'HomeOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
    [MODULES.DELIVERY]: {
        name: 'Phiếu giao hàng',
        icon: 'CarOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE, ACTIONS.EXPORT],
    },
    [MODULES.TRANSACTIONS]: {
        name: 'Giao dịch',
        icon: 'DollarOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE, ACTIONS.APPROVE],
    },
    [MODULES.COMPLAINTS]: {
        name: 'Khiếu nại',
        icon: 'ExclamationCircleOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
    [MODULES.RETURNS]: {
        name: 'Đơn hoàn trả',
        icon: 'RollbackOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE, ACTIONS.APPROVE],
    },
    [MODULES.STATISTICS]: {
        name: 'Thống kê',
        icon: 'BarChartOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.EXPORT],
    },
    [MODULES.PARAMETERS]: {
        name: 'Tham số hệ thống',
        icon: 'SettingOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.EDIT],
    },
    [MODULES.WAREHOUSES]: {
        name: 'Quản lý kho',
        icon: 'BankOutlined',
        actions: [ACTIONS.VIEW, ACTIONS.CREATE, ACTIONS.EDIT, ACTIONS.DELETE],
    },
};

// ═══════════════════════════════════════════════════════════════
// ACTION LABELS - Tên hiển thị của các actions
// ═══════════════════════════════════════════════════════════════
const ACTION_LABELS = {
    [ACTIONS.VIEW]: 'Xem',
    [ACTIONS.CREATE]: 'Tạo',
    [ACTIONS.EDIT]: 'Sửa',
    [ACTIONS.DELETE]: 'Xóa',
    [ACTIONS.APPROVE]: 'Duyệt',
    [ACTIONS.CANCEL]: 'Hủy',
    [ACTIONS.EXPORT]: 'Xuất',
};

module.exports = {
    MODULES,
    ACTIONS,
    PERMISSIONS,
    DEFAULT_ROLE_PERMISSIONS,
    PERMISSION_METADATA,
    ACTION_LABELS,
    getAllPermissions,
    permissionsToMap,
};
