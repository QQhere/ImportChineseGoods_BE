const { body, param, query, validationResult } = require('express-validator');
const { validate } = require('./authValidator');

const isMaxTwoDecimalPlaces = (value) => {
    if (value === null || value === undefined) return true;
    const decimalPart = String(value).split('.')[1];
    return !decimalPart || decimalPart.length <= 2;
};

const validateCreateOrder = [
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

const validateUpdateOrder = [
    param('id')
        .notEmpty()
        .withMessage('Order ID không được để trống')
        .isString()
        .withMessage('Order ID phải là chuỗi'),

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

const validateCreateProduct = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Tên sản phẩm không được để trống')
        .isLength({ min: 1, max: 200 })
        .withMessage('Tên sản phẩm phải từ 1-200 ký tự'),

    body('quantity')
        .notEmpty()
        .withMessage('Số lượng không được để trống')
        .isInt({ min: 1 })
        .withMessage('Số lượng phải >= 1'),

    body('price')
        .notEmpty()
        .withMessage('Giá không được để trống')
        .isFloat({ min: 0 })
        .withMessage('Giá phải >= 0')
        .custom(isMaxTwoDecimalPlaces)
        .withMessage('Giá chỉ được tối đa 2 số thập phân'),

    body('link').optional().trim().isURL().withMessage('Link sản phẩm không hợp lệ'),

    body('shop')
        .optional()
        .trim()
        .isLength({ max: 200 })
        .withMessage('Tên shop không được vượt quá 200 ký tự'),

    body('description')
        .optional()
        .trim()
        .isLength({ max: 1000 })
        .withMessage('Mô tả không được vượt quá 1000 ký tự'),

    body('note')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Ghi chú không được vượt quá 500 ký tự'),

    validate,
];

const validateAssignContractCode = [
    param('id').notEmpty().withMessage('Order ID không được để trống'),

    body('contract_code')
        .trim()
        .notEmpty()
        .withMessage('Mã hợp đồng không được để trống')
        .isLength({ min: 1, max: 100 })
        .withMessage('Mã hợp đồng phải từ 1-100 ký tự'),

    validate,
];

const validateAssignBOL = [
    param('id').notEmpty().withMessage('Order ID không được để trống'),

    body('bol_code')
        .trim()
        .notEmpty()
        .withMessage('Mã vận đơn không được để trống')
        .isLength({ min: 1, max: 100 })
        .withMessage('Mã vận đơn phải từ 1-100 ký tự'),

    validate,
];

const validatePagination = [
    query('page').optional().isInt({ min: 1 }).withMessage('Page phải là số nguyên dương'),

    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('Page size phải từ 1-100'),

    validate,
];

const validateUpdateProductOrder = [
    param('id').notEmpty().withMessage('Product ID không được để trống'),

    body('quantity').optional().isInt({ min: 1 }).withMessage('Số lượng phải >= 1'),

    body('price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Giá phải >= 0')
        .custom(isMaxTwoDecimalPlaces)
        .withMessage('Giá chỉ được tối đa 2 số thập phân'),

    validate,
];

module.exports = {
    validateCreateOrder,
    validateUpdateOrder,
    validateCreateProduct,
    validateUpdateProductOrder,
    validateAssignContractCode,
    validateAssignBOL,
    validatePagination,
};
