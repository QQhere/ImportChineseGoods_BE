const FEES = {
    PURCHASE_FEE_RATE: 0.03,
    MINIMUM_PURCHASE_FEE: 10000,
    DEFAULT_WEIGHT_FEE: 25000,
    DEFAULT_ORIGINAL_WEIGHT_FEE: 25000,
};

const EXCHANGE_RATES = {
    DEFAULT_RATE: 3500,
    MIN_RATE: 3000,
    MAX_RATE: 5000,
};

const PAGINATION = {
    DEFAULT_PAGE_SIZE: 50,
    MAX_PAGE_SIZE: 100,
    MIN_PAGE: 1,
};

const CUSTOMER = {
    DEFAULT_DEPOSIT_RATE: 100,
    MIN_DEPOSIT_RATE: 50,
    MAX_PURCHASE_DISCOUNT: 10,
    MAX_SHIPPING_DISCOUNT: 20,
    ID_PREFIX: 'A',
    ID_NUMBER_LENGTH: 4,
    MAX_ID_NUMBER: 9999,
};

const ORDER = {
    MIN_COMMODITY_MONEY: 0,
    MAX_COMMODITY_MONEY: 999999999,
    MIN_WEIGHT: 0,
    MAX_WEIGHT: 10000,
    DEFAULT_PRODUCT_COUNT: 1,
};

const TRANSACTION = {
    MIN_WITHDRAW_AMOUNT: 50000,
    MAX_WITHDRAW_AMOUNT: 100000000,
    MIN_DEPOSIT_AMOUNT: 10000,
    MAX_DEPOSIT_AMOUNT: 500000000,
};

const SECURITY = {
    BCRYPT_SALT_ROUNDS: 10,
    JWT_EXPIRY: '15d',
    REFRESH_TOKEN_EXPIRY: '30d',
    MAX_LOGIN_ATTEMPTS: 5,
    LOCKOUT_DURATION: 15,
};

const UPLOAD = {
    MAX_FILE_SIZE: 5 * 1024 * 1024,
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    MAX_IMAGES_PER_PRODUCT: 10,
};

const WAREHOUSE = {
    CHINA_WAREHOUSE_ID: 1,
    VIETNAM_WAREHOUSE_ID: 2,
};

const STATUS = {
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

    TRANSACTION: {
        PROCESSING: 'processing',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled',
    },

    COMPLAINT: {
        PENDING: 'pending',
        PROCESSING: 'processing',
        COMPLETED: 'completed',
        CANCELLED: 'cancelled',
    },
};

const VALIDATION = {
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PHONE_REGEX: /^(0|\+84)[0-9]{9,10}$/,
    MIN_NAME_LENGTH: 2,
    MAX_NAME_LENGTH: 100,
    MAX_ADDRESS_LENGTH: 500,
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
