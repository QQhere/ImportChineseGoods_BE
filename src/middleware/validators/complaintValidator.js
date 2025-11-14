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
        .optional({ values: 'null' })
        .isString()
        .withMessage('Order ID phải là chuỗi'),

    body('consignment_id')
        .optional({ values: 'null' })
        .isString()
        .withMessage('Consignment ID phải là chuỗi'),

    body('type')
        .notEmpty()
        .withMessage('Loại khiếu nại không được để trống')
        .isIn([
            'incorrect_deduction',
            'delayed_order_processing',
            'poor_staff_attitude',
            'damaged_item',
            'refund_not_received',
            'incorrect_order_amount',
            'wrong_item',
            'missing_item',
        ])
        .withMessage('Loại khiếu nại không hợp lệ'),

    body('description')
        .trim()
        .notEmpty()
        .withMessage('Mô tả không được để trống')
        .isLength({ min: 10, max: 2000 })
        .withMessage('Mô tả phải từ 10-2000 ký tự'),

    body('image_url')
        .optional({ values: 'null' })
        .isString()
        .withMessage('Image URL phải là chuỗi'),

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
        .isIn(['pending', 'processing', 'completed', 'cancelled'])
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
