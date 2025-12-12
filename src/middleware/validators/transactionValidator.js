/**
 * Transaction Validation Rules
 */

const { body, param, validationResult } = require('express-validator');
const { validate } = require('./authValidator');

/**
 * Withdraw Transaction Validation
 */
const validateWithdraw = [
    body('value')
        .notEmpty()
        .withMessage('Số tiền không được để trống')
        .isFloat({ min: 50000, max: 100000000 })
        .withMessage('Số tiền rút phải từ 50,000 - 100,000,000 VND'),

    body('content')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Nội dung không được vượt quá 500 ký tự'),

    validate,
];

/**
 * Create Transaction Validation (Admin/Accountant)
 * Chỉ cho phép nạp tiền (deposit) hoặc rút tiền (withdraw)
 */
const validateCreateTransaction = [
    body('customer_id')
        .notEmpty()
        .withMessage('Customer ID không được để trống')
        .isString()
        .withMessage('Customer ID phải là chuỗi'),

    body('value')
        .notEmpty()
        .withMessage('Số tiền không được để trống')
        .isFloat({ min: 1 })
        .withMessage('Số tiền phải là số lớn hơn 0'),

    body('category')
        .notEmpty()
        .withMessage('Loại giao dịch không được để trống')
        .isIn(['deposit', 'withdraw'])
        .withMessage('Loại giao dịch phải là deposit hoặc withdraw'),

    body('content')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Nội dung không được vượt quá 500 ký tự'),

    validate,
];

/**
 * Approve Transaction Validation
 */
const validateApproveTransaction = [
    param('id')
        .notEmpty()
        .withMessage('Transaction ID không được để trống')
        .isInt({ min: 1 })
        .withMessage('Transaction ID phải là số nguyên dương'),

    validate,
];

/**
 * Deposit Transaction Validation
 */
const validateDeposit = [
    param('orderId')
        .notEmpty()
        .withMessage('Order ID không được để trống')
        .isString()
        .withMessage('Order ID phải là chuỗi'),

    body('value')
        .notEmpty()
        .withMessage('Số tiền không được để trống')
        .isFloat({ min: 10000, max: 500000000 })
        .withMessage('Số tiền đặt cọc phải từ 10,000 - 500,000,000 VND'),

    validate,
];

module.exports = {
    validateWithdraw,
    validateCreateTransaction,
    validateApproveTransaction,
    validateDeposit,
};
