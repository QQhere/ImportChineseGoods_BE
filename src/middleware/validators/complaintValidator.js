/**
 * Complaint Validation Rules
 */

const { body, param, query, validationResult } = require('express-validator');
const { validate } = require('./authValidator');

/**
 * Create Complaint Validation
 */
const validateCreateComplaint = [
    body('order_id')
        .notEmpty()
        .withMessage('Order ID không được để trống')
        .isString()
        .withMessage('Order ID phải là chuỗi'),

    body('type')
        .notEmpty()
        .withMessage('Loại khiếu nại không được để trống')
        .isIn(['product_quality', 'shipping', 'service', 'other'])
        .withMessage('Loại khiếu nại không hợp lệ'),

    body('title')
        .trim()
        .notEmpty()
        .withMessage('Tiêu đề không được để trống')
        .isLength({ min: 5, max: 200 })
        .withMessage('Tiêu đề phải từ 5-200 ký tự'),

    body('content')
        .trim()
        .notEmpty()
        .withMessage('Nội dung không được để trống')
        .isLength({ min: 10, max: 2000 })
        .withMessage('Nội dung phải từ 10-2000 ký tự'),

    body('images').optional().isArray().withMessage('Images phải là mảng'),

    validate,
];

/**
 * Update Complaint Validation
 */
const validateUpdateComplaint = [
    param('id')
        .notEmpty()
        .withMessage('Complaint ID không được để trống')
        .isInt({ min: 1 })
        .withMessage('Complaint ID phải là số nguyên dương'),

    body('status')
        .optional()
        .isIn(['pending', 'processing', 'resolved', 'rejected'])
        .withMessage('Trạng thái không hợp lệ'),

    body('response')
        .optional()
        .trim()
        .isLength({ max: 2000 })
        .withMessage('Phản hồi không được vượt quá 2000 ký tự'),

    body('note')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Ghi chú không được vượt quá 1000 ký tự'),

    validate,
];

/**
 * Query Pagination Validation
 */
const validatePagination = [
    query('page').optional().isInt({ min: 1 }).withMessage('Page phải là số nguyên dương'),

    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('Page size phải từ 1-100'),

    validate,
];

module.exports = {
    validateCreateComplaint,
    validateUpdateComplaint,
    validatePagination,
};
