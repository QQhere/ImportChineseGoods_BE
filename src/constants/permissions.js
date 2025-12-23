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

const ACTIONS = {
    VIEW: 'view',
    CREATE: 'create',
    EDIT: 'edit',
    DELETE: 'delete',
    APPROVE: 'approve',
    CANCEL: 'cancel',
    EXPORT: 'export',
};

const PERMISSIONS = {
    ORDERS: {
        VIEW: 'orders.view',
        CREATE: 'orders.create',
        EDIT: 'orders.edit',
        DELETE: 'orders.delete',
        APPROVE: 'orders.approve',
        CANCEL: 'orders.cancel',
    },

    CONSIGNMENTS: {
        VIEW: 'consignments.view',
        CREATE: 'consignments.create',
        EDIT: 'consignments.edit',
        DELETE: 'consignments.delete',
        CANCEL: 'consignments.cancel',
    },

    CUSTOMERS: {
        VIEW: 'customers.view',
        CREATE: 'customers.create',
        EDIT: 'customers.edit',
        DELETE: 'customers.delete',
    },

    EMPLOYEES: {
        VIEW: 'employees.view',
        CREATE: 'employees.create',
        EDIT: 'employees.edit',
        DELETE: 'employees.delete',
    },

    WAREHOUSE_TQ: {
        VIEW: 'warehouse_tq.view',
        CREATE: 'warehouse_tq.create',
        EDIT: 'warehouse_tq.edit',
        DELETE: 'warehouse_tq.delete',
    },

    WAREHOUSE_VN: {
        VIEW: 'warehouse_vn.view',
        CREATE: 'warehouse_vn.create',
        EDIT: 'warehouse_vn.edit',
        DELETE: 'warehouse_vn.delete',
    },

    DELIVERY: {
        VIEW: 'delivery.view',
        CREATE: 'delivery.create',
        EDIT: 'delivery.edit',
        DELETE: 'delivery.delete',
        EXPORT: 'delivery.export',
    },

    TRANSACTIONS: {
        VIEW: 'transactions.view',
        CREATE: 'transactions.create',
        EDIT: 'transactions.edit',
        DELETE: 'transactions.delete',
        APPROVE: 'transactions.approve',
    },

    COMPLAINTS: {
        VIEW: 'complaints.view',
        CREATE: 'complaints.create',
        EDIT: 'complaints.edit',
        DELETE: 'complaints.delete',
    },

    RETURNS: {
        VIEW: 'returns.view',
        CREATE: 'returns.create',
        EDIT: 'returns.edit',
        DELETE: 'returns.delete',
        APPROVE: 'returns.approve',
    },

    STATISTICS: {
        VIEW: 'statistics.view',
        EXPORT: 'statistics.export',
    },

    PARAMETERS: {
        VIEW: 'parameters.view',
        EDIT: 'parameters.edit',
    },

    WAREHOUSES: {
        VIEW: 'warehouses.view',
        CREATE: 'warehouses.create',
        EDIT: 'warehouses.edit',
        DELETE: 'warehouses.delete',
    },
};

const getAllPermissions = () => {
    const allPermissions = [];
    Object.values(PERMISSIONS).forEach((module) => {
        Object.values(module).forEach((permission) => {
            allPermissions.push(permission);
        });
    });
    return allPermissions;
};

const permissionsToMap = (permissionsArray) => {
    const map = {};
    permissionsArray.forEach((permission) => {
        map[permission] = true;
    });
    return map;
};

const DEFAULT_ROLE_PERMISSIONS = {
    admin: getAllPermissions(),

    accountant: [
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CUSTOMERS.VIEW,
        PERMISSIONS.DELIVERY.VIEW,
        PERMISSIONS.TRANSACTIONS.VIEW,
        PERMISSIONS.TRANSACTIONS.CREATE,
        PERMISSIONS.TRANSACTIONS.EDIT,
        PERMISSIONS.TRANSACTIONS.APPROVE,
        PERMISSIONS.STATISTICS.VIEW,
        PERMISSIONS.STATISTICS.EXPORT,
        PERMISSIONS.RETURNS.VIEW,
        PERMISSIONS.RETURNS.APPROVE,
    ],

    sales: [
        PERMISSIONS.CUSTOMERS.VIEW,
        PERMISSIONS.CUSTOMERS.CREATE,
        PERMISSIONS.CUSTOMERS.EDIT,
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.ORDERS.CREATE,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CONSIGNMENTS.CREATE,
        PERMISSIONS.COMPLAINTS.VIEW,
        PERMISSIONS.TRANSACTIONS.VIEW,
    ],

    order: [
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.ORDERS.CREATE,
        PERMISSIONS.ORDERS.EDIT,
        PERMISSIONS.ORDERS.APPROVE,
        PERMISSIONS.ORDERS.CANCEL,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.CONSIGNMENTS.CREATE,
        PERMISSIONS.CONSIGNMENTS.EDIT,
        PERMISSIONS.CONSIGNMENTS.CANCEL,
        PERMISSIONS.CUSTOMERS.VIEW,
        PERMISSIONS.RETURNS.VIEW,
        PERMISSIONS.RETURNS.CREATE,
        PERMISSIONS.RETURNS.EDIT,
    ],

    warehouse: [
        PERMISSIONS.WAREHOUSE_TQ.VIEW,
        PERMISSIONS.WAREHOUSE_TQ.CREATE,
        PERMISSIONS.WAREHOUSE_TQ.EDIT,
        PERMISSIONS.WAREHOUSE_VN.VIEW,
        PERMISSIONS.WAREHOUSE_VN.CREATE,
        PERMISSIONS.WAREHOUSE_VN.EDIT,
        PERMISSIONS.DELIVERY.VIEW,
        PERMISSIONS.DELIVERY.CREATE,
        PERMISSIONS.DELIVERY.EDIT,
        PERMISSIONS.DELIVERY.EXPORT,
        PERMISSIONS.ORDERS.VIEW,
        PERMISSIONS.CONSIGNMENTS.VIEW,
        PERMISSIONS.WAREHOUSES.VIEW,
    ],
};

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
