/**
 * Consignment Validation Rules
 */

const { body, param, query, validationResult } = require('express-validator');
const { validate } = require('./authValidator');

/**
 * Create Consignment Validation
 */
const validateCreateConsignment = [
    // destination_warehouse_id is optional - will fallback to customer's default_warehouse_id
    body('destination_warehouse_id')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Destination Warehouse ID phải là số nguyên dương'),

    body('commodity_money').optional().isFloat({ min: 0 }).withMessage('Tiền hàng phải >= 0'),

    body('china_shipping_fee')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Phí vận chuyển TQ phải >= 0'),

    body('weight')
        .optional()
        .isFloat({ min: 0, max: 10000 })
        .withMessage('Cân nặng phải từ 0-10000 kg'),

    body('note')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Ghi chú không được vượt quá 1000 ký tự'),

    validate,
];

/**
 * Update Consignment Validation
 */
const validateUpdateConsignment = [
    param('id')
        .notEmpty()
        .withMessage('Consignment ID không được để trống')
        .isString()
        .withMessage('Consignment ID phải là chuỗi'),

    body('commodity_money').optional().isFloat({ min: 0 }).withMessage('Tiền hàng phải >= 0'),

    body('china_shipping_fee')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Phí vận chuyển TQ phải >= 0'),

    body('weight')
        .optional()
        .isFloat({ min: 0, max: 10000 })
        .withMessage('Cân nặng phải từ 0-10000 kg'),

    body('incurred_fee').optional().isFloat({ min: 0 }).withMessage('Phí phát sinh phải >= 0'),

    body('counting_fee').optional().isFloat({ min: 0 }).withMessage('Phí đếm phải >= 0'),

    body('packing_fee').optional().isFloat({ min: 0 }).withMessage('Phí đóng gói phải >= 0'),

    body('purchase_discount')
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage('Chiết khấu mua phải từ 0-100%'),

    body('shipping_discount')
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage('Chiết khấu vận chuyển phải từ 0-100%'),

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
    validateCreateConsignment,
    validateUpdateConsignment,
    validatePagination,
};
