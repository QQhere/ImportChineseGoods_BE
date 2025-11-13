/**
 * Authentication & User Validation Rules
 * Using express-validator
 */

const { body, validationResult } = require('express-validator');

/**
 * Validation middleware to handle errors
 */
const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            EC: -1,
            EM: 'Dữ liệu không hợp lệ',
            DT: {
                errors: errors.array().map((err) => ({
                    field: err.path,
                    message: err.msg,
                    value: err.value,
                })),
            },
        });
    }
    next();
};

/**
 * Customer Registration Validation
 */
const validateCustomerRegistration = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Tên không được để trống')
        .isLength({ min: 2, max: 100 })
        .withMessage('Tên phải từ 2-100 ký tự')
        .matches(/^[a-zA-ZÀ-ỹ\s]+$/)
        .withMessage('Tên chỉ được chứa chữ cái và khoảng trắng'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email không được để trống')
        .isEmail()
        .withMessage('Email không hợp lệ')
        .normalizeEmail(),

    body('phone')
        .trim()
        .notEmpty()
        .withMessage('Số điện thoại không được để trống')
        .matches(/^(0|\+84)[0-9]{9,10}$/)
        .withMessage('Số điện thoại không hợp lệ'),

    body('password')
        .notEmpty()
        .withMessage('Mật khẩu không được để trống')
        .isLength({ min: 8 })
        .withMessage('Mật khẩu phải có ít nhất 8 ký tự'),

    body('address')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Địa chỉ không được vượt quá 500 ký tự'),

    validate,
];

/**
 * Customer Login Validation
 */
const validateCustomerLogin = [
    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email không được để trống')
        .isEmail()
        .withMessage('Email không hợp lệ')
        .normalizeEmail(),

    body('password').notEmpty().withMessage('Mật khẩu không được để trống'),

    validate,
];

/**
 * Employee Registration Validation
 */
const validateEmployeeRegistration = [
    body('name')
        .trim()
        .notEmpty()
        .withMessage('Tên không được để trống')
        .isLength({ min: 2, max: 100 })
        .withMessage('Tên phải từ 2-100 ký tự'),

    body('email')
        .trim()
        .notEmpty()
        .withMessage('Email không được để trống')
        .isEmail()
        .withMessage('Email không hợp lệ')
        .normalizeEmail(),

    body('username')
        .trim()
        .notEmpty()
        .withMessage('Username không được để trống')
        .isLength({ min: 3, max: 50 })
        .withMessage('Username phải từ 3-50 ký tự')
        .matches(/^[a-zA-Z0-9_]+$/)
        .withMessage('Username chỉ được chứa chữ, số và dấu gạch dưới'),

    body('phone')
        .trim()
        .notEmpty()
        .withMessage('Số điện thoại không được để trống')
        .matches(/^(0|\+84)[0-9]{9,10}$/)
        .withMessage('Số điện thoại không hợp lệ'),

    body('password')
        .notEmpty()
        .withMessage('Mật khẩu không được để trống')
        .isLength({ min: 8 })
        .withMessage('Mật khẩu phải có ít nhất 8 ký tự'),

    body('role')
        .notEmpty()
        .withMessage('Role không được để trống')
        .isIn(['admin', 'accountant', 'sales', 'order', 'warehouse'])
        .withMessage('Role không hợp lệ'),

    validate,
];

/**
 * Employee Login Validation
 */
const validateEmployeeLogin = [
    body('username').trim().notEmpty().withMessage('Username không được để trống'),

    body('password').notEmpty().withMessage('Mật khẩu không được để trống'),

    validate,
];

/**
 * Change Password Validation
 */
const validateChangePassword = [
    body('oldPassword').notEmpty().withMessage('Mật khẩu cũ không được để trống'),

    body('newPassword')
        .notEmpty()
        .withMessage('Mật khẩu mới không được để trống')
        .isLength({ min: 8 })
        .withMessage('Mật khẩu mới phải có ít nhất 8 ký tự'),

    body('confirmPassword')
        .notEmpty()
        .withMessage('Xác nhận mật khẩu không được để trống')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Mật khẩu xác nhận không khớp');
            }
            return true;
        }),

    validate,
];

module.exports = {
    validateCustomerRegistration,
    validateCustomerLogin,
    validateEmployeeRegistration,
    validateEmployeeLogin,
    validateChangePassword,
    validate,
};
