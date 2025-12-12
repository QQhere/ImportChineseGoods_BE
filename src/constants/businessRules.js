/**
 * Business Rules Constants
 * Centralized configuration for business logic
 */

// Fee Calculations
const FEES = {
    // Purchase fee rate (3% of commodity money * rate)
    PURCHASE_FEE_RATE: 0.03,

    // Minimum purchase fee (VND)
    MINIMUM_PURCHASE_FEE: 10000,

    // Default weight fee (VND per kg)
    DEFAULT_WEIGHT_FEE: 25000,

    // Default original weight fee
    DEFAULT_ORIGINAL_WEIGHT_FEE: 25000,
};

// Exchange Rates
const EXCHANGE_RATES = {
    // Default CNY to VND exchange rate
    DEFAULT_RATE: 3500,

    // Minimum acceptable rate
    MIN_RATE: 3000,

    // Maximum acceptable rate
    MAX_RATE: 5000,
};

// Pagination
const PAGINATION = {
    // Default page size
    DEFAULT_PAGE_SIZE: 50,

    // Maximum page size
    MAX_PAGE_SIZE: 100,

    // Minimum page number
    MIN_PAGE: 1,
};

// Customer Settings
const CUSTOMER = {
    // Default deposit rate (%)
    DEFAULT_DEPOSIT_RATE: 100,

    // Minimum deposit rate (%)
    MIN_DEPOSIT_RATE: 50,

    // Maximum purchase discount (%)
    MAX_PURCHASE_DISCOUNT: 10,

    // Maximum shipping discount (%)
    MAX_SHIPPING_DISCOUNT: 20,

    // Customer ID prefix
    ID_PREFIX: 'A',

    // ID number length
    ID_NUMBER_LENGTH: 4,

    // Max ID number
    MAX_ID_NUMBER: 9999,
};

// Order Settings
const ORDER = {
    // Minimum commodity money
    MIN_COMMODITY_MONEY: 0,

    // Maximum commodity money (for validation)
    MAX_COMMODITY_MONEY: 999999999,

    // Minimum weight (kg)
    MIN_WEIGHT: 0,

    // Maximum weight (kg)
    MAX_WEIGHT: 10000,

    // Default number of products
    DEFAULT_PRODUCT_COUNT: 1,
};

// Transaction Settings
const TRANSACTION = {
    // Minimum withdraw amount (VND)
    MIN_WITHDRAW_AMOUNT: 50000,

    // Maximum withdraw amount (VND)
    MAX_WITHDRAW_AMOUNT: 100000000,

    // Minimum deposit amount (VND)
    MIN_DEPOSIT_AMOUNT: 10000,

    // Maximum deposit amount (VND)
    MAX_DEPOSIT_AMOUNT: 500000000,
};

// Security
const SECURITY = {
    // Password hash salt rounds
    BCRYPT_SALT_ROUNDS: 10,

    // JWT expiry (default: 15 days)
    JWT_EXPIRY: '15d',

    // Refresh token expiry (if implemented)
    REFRESH_TOKEN_EXPIRY: '30d',

    // Max login attempts before lockout
    MAX_LOGIN_ATTEMPTS: 5,

    // Lockout duration (minutes)
    LOCKOUT_DURATION: 15,
};

// File Upload
const UPLOAD = {
    // Maximum file size (bytes) - 5MB
    MAX_FILE_SIZE: 5 * 1024 * 1024,

    // Allowed image types
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],

    // Maximum images per product
    MAX_IMAGES_PER_PRODUCT: 10,
};

// Warehouse
const WAREHOUSE = {
    // Default warehouse IDs
    CHINA_WAREHOUSE_ID: 1,
    VIETNAM_WAREHOUSE_ID: 2,
};

// Status Values
const STATUS = {
    // Order statuses
    ORDER: {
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
    },

    // Transaction statuses
    TRANSACTION: {
        PROCESSING: 'processing',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled',
    },

    // Complaint statuses
    COMPLAINT: {
        PENDING: 'pending',
        PROCESSING: 'processing',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled',
    },
};

// Validation Rules
const VALIDATION = {
    // Email regex
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,

    // Phone regex (Vietnam)
    PHONE_REGEX: /^(0|\+84)[0-9]{9,10}$/,

    // Name min length
    MIN_NAME_LENGTH: 2,

    // Name max length
    MAX_NAME_LENGTH: 100,

    // Address max length
    MAX_ADDRESS_LENGTH: 500,

    // Note max length
    MAX_NOTE_LENGTH: 1000,
};

module.exports = {
    FEES,
    EXCHANGE_RATES,
    PAGINATION,
    CUSTOMER,
    ORDER,
    TRANSACTION,
    SECURITY,
    UPLOAD,
    WAREHOUSE,
    STATUS,
    VALIDATION,
};
