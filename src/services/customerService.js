require('dotenv').config();

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const sequelize = require('../config');
const Customer = sequelize.models.Customer;
const Employee = sequelize.models.Employee;
const responseCodes = require('../utils/responseTypes');
const { Op, literal } = require('sequelize');
const { name } = require('ejs');
const { validatePassword, sanitizePassword } = require('../utils/passwordValidator');
const { SECURITY, PAGINATION } = require('../constants/businessRules');
const logger = require('../config/logger');
const tokenService = require('./tokenService');

const saltRounds = SECURITY.BCRYPT_SALT_ROUNDS;

const createCustomerService = async (data) => {
    try {
        const lastCustomer = await Customer.findOne({
            order: [['id', 'DESC']],
            attributes: ['id'],
        });

        let newId = 'A0001';

        if (lastCustomer) {
            const lastId = lastCustomer.id;
            const prefix = lastId[0];
            const number = parseInt(lastId.slice(1));

            if (number < 9999) {
                newId = `${prefix}${String(number + 1).padStart(4, '0')}`;
            } else {
                const nextPrefix = String.fromCharCode(prefix.charCodeAt(0) + 1);
                newId = `${nextPrefix}0001`;
            }
        }

        const customer = await Customer.findOne({ where: { email: data.email } });
        if (customer) {
            return responseCodes.EMAIL_EXISTS;
        }

        const customerPhone = await Customer.findOne({ where: { phone: data.phone } });
        if (customerPhone) {
            return responseCodes.PHONE_EXISTS;
        }

        const sanitizedPassword = sanitizePassword(data.password);
        const passwordValidation = validatePassword(sanitizedPassword);

        if (!passwordValidation.isValid) {
            return {
                EC: -1,
                EM: 'Mật khẩu không đủ mạnh',
                DT: { errors: passwordValidation.errors },
            };
        }

        const hashPassword = await bcrypt.hash(sanitizedPassword, saltRounds);

        const customers = await Customer.create({
            id: newId,
            name: data.name,
            email: data.email,
            password: hashPassword,
            phone: data.phone,
        });

        return {
            ...responseCodes.REGISTER_SUCCESS,
            DT: {
                customer: customers,
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const loginCustomerService = async (data, req) => {
    try {
        const customer = await Customer.findOne({ where: { email: data.email } });
        if (!customer) {
            return responseCodes.INVALID_CREDENTIALS;
        }

        if (customer.locked_until && new Date() < customer.locked_until) {
            return {
                EC: -1,
                EM: 'Tài khoản đã bị khóa tạm thời do đăng nhập sai quá nhiều lần',
                DT: { locked_until: customer.locked_until },
            };
        }

        if (!customer.password) {
            return {
                EC: -1,
                EM: 'Tài khoản này sử dụng đăng nhập qua Google. Vui lòng sử dụng nút "Đăng nhập với Google".',
                DT: null,
            };
        }

        const match = await bcrypt.compare(data.password, customer.password);
        if (!match) {
            const newAttempts = (customer.failed_login_attempts || 0) + 1;
            const updates = { failed_login_attempts: newAttempts };

            if (newAttempts >= 5) {
                updates.locked_until = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
            }

            await customer.update(updates);
            return responseCodes.INVALID_CREDENTIALS;
        }

        const ipAddress = req?.ip || req?.connection?.remoteAddress || null;
        await customer.update({
            failed_login_attempts: 0,
            locked_until: null,
            last_login_at: new Date(),
            last_login_ip: ipAddress,
        });

        const { accessToken, refreshToken } = await tokenService.generateTokensForLogin(
            customer,
            'customer',
            req
        );

        return {
            ...responseCodes.LOGIN_SUCCESS,
            DT: {
                access_token: accessToken,
                refresh_token: refreshToken,
                user: {
                    id: customer.id,
                    name: customer.name,
                    email: customer.email,
                    avatar: customer.avatar,
                    auth_provider: customer.auth_provider,
                    email_verified: customer.email_verified,
                },
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllCustomerService = async (page, pageSize, user) => {
    try {
        const whereCondition = { is_active: true };

        if (user?.role === 'sales') {
            whereCondition.employee_id = user.id;
        }

        const result = await Customer.findAndCountAll({
            attributes: { exclude: ['password'] },
            offset: (page - 1) * pageSize,
            limit: pageSize,
            where: whereCondition,
            order: [['update_at', 'DESC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: result,
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateCustomerService = async (id, data) => {
    try {
        const customer = await Customer.findOne({ where: { id } });
        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        await customer.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                customer,
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteCustomerService = async (id) => {
    try {
        const customer = await Customer.findOne({ where: { id } });
        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        await customer.update({
            is_active: false,
        });
        return responseCodes.DELETE_SUCCESS;
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getCustomerByIdService = async (id) => {
    try {
        const customer = await Customer.findOne({
            where: { id },
            attributes: { exclude: ['password', 'avatar'] },
            include: [
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'name'],
                },
            ],
        });
        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }
        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                customer,
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const searchCustomerService = async (query, page, pageSize, user) => {
    try {
        const conditions = {};

        if (user?.role === 'sales') {
            conditions.employee_id = user.id;
        }

        if (query?.search) {
            conditions[Op.and] = conditions[Op.and] || [];
            conditions[Op.and].push({
                [Op.or]: [
                    { email: { [Op.like]: `%${query.search}%` } },
                    { id: { [Op.like]: `%${query.search}%` } },
                    { phone: { [Op.like]: `%${query.search}%` } },
                    { name: { [Op.like]: `%${query.search}%` } },
                ],
            });
        }

        const customers = await Customer.findAndCountAll({
            order: [['create_at', 'DESC']],
            distinct: true,
            offset: (page - 1) * pageSize,
            limit: pageSize,
            where: conditions,
            attributes: { exclude: ['password'] },
            include: [
                {
                    model: Employee,
                    as: 'employee',
                    attributes: ['id', 'name'],
                },
            ],
        });
        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                customers,
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const editInfoService = async (user, data) => {
    try {
        const customer = await Customer.findOne({ where: { id: user.id } });
        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        if (data.email && data.email !== customer.email) {
            const emailExists = await Customer.findOne({ where: { email: data.email } });
            if (emailExists) {
                return responseCodes.EMAIL_EXISTS;
            }
        }

        if (data.phone && data.phone !== customer.phone) {
            const phoneExists = await Customer.findOne({ where: { phone: data.phone } });
            if (phoneExists) {
                return responseCodes.PHONE_EXISTS;
            }
        }

        await customer.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                customer,
            },
        };
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const changePasswordService = async (id, data) => {
    try {
        const customer = await Customer.findOne({ where: { id } });
        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        const match = await bcrypt.compare(data.oldPassword, customer.password);
        if (!match) {
            return responseCodes.NO_MATCH_PASSWORD;
        }

        // Validate new password strength
        const sanitizedPassword = sanitizePassword(data.newPassword);
        const passwordValidation = validatePassword(sanitizedPassword);
        if (!passwordValidation.isValid) {
            return {
                EC: -1,
                EM: passwordValidation.errors[0],
                DT: { errors: passwordValidation.errors },
            };
        }

        const hashPassword = await bcrypt.hash(sanitizedPassword, saltRounds);
        await customer.update({
            password: hashPassword,
        });
        return responseCodes.CHANGE_PASSWORD_SUCCESS;
    } catch (error) {
        logger.logError('Customer service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const refreshTokenService = async (refreshToken, req) => {
    try {
        const result = await tokenService.rotateRefreshToken(
            refreshToken,
            req?.headers['user-agent'],
            req?.ip
        );

        if (!result) {
            return {
                EC: -1,
                EM: 'Refresh token không hợp lệ hoặc đã hết hạn',
                DT: null,
            };
        }

        // SECURITY: Phát hiện token reuse - có thể là tấn công
        if (result.error === 'TOKEN_REUSE_DETECTED') {
            logger.warn(`Token reuse detected for user ${result.userId} (${result.userType}). All sessions revoked.`);
            return {
                EC: -3,
                EM: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại trên tất cả thiết bị.',
                DT: {
                    tokenReuseDetected: true,
                    allSessionsRevoked: true,
                },
            };
        }

        let user;
        if (result.userType === 'customer') {
            user = await Customer.findByPk(result.userId);
        } else {
            user = await Employee.findByPk(result.userId);
        }

        if (!user) {
            return {
                EC: -1,
                EM: 'Người dùng không tồn tại',
                DT: null,
            };
        }

        const accessTokenPayload = {
            id: user.id,
            name: user.name,
            email: user.email,
        };

        if (result.userType === 'employee') {
            accessTokenPayload.username = user.username;
            accessTokenPayload.role = user.role;
        }

        const accessToken = tokenService.generateAccessToken(accessTokenPayload);

        return {
            EC: 0,
            EM: 'Refresh token thành công',
            DT: {
                access_token: accessToken,
                refresh_token: result.refreshToken,
                user_type: result.userType,
            },
        };
    } catch (error) {
        logger.logError('Refresh token error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const logoutService = async (refreshToken) => {
    try {
        if (refreshToken) {
            await tokenService.revokeRefreshToken(refreshToken);
        }
        return {
            EC: 0,
            EM: 'Đăng xuất thành công',
            DT: null,
        };
    } catch (error) {
        logger.logError('Logout error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const forgotPasswordService = async (email) => {
    try {
        const customer = await Customer.findOne({ where: { email } });

        if (!customer) {
            return {
                EC: 0,
                EM: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu',
                DT: null,
            };
        }

        if (customer.auth_provider !== 'local' && customer.auth_provider !== 'mixed') {
            return {
                EC: 0,
                EM: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu',
                DT: null,
            };
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

        await customer.update({
            password_reset_token: hashedToken,
            password_reset_expires: new Date(Date.now() + 60 * 60 * 1000),
        });

        return {
            EC: 0,
            EM: 'Nếu email tồn tại trong hệ thống, bạn sẽ nhận được link đặt lại mật khẩu',
            DT: {
                resetToken,
                email: customer.email,
                name: customer.name,
            },
        };
    } catch (error) {
        logger.logError('Forgot password error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const resetPasswordService = async (token, newPassword) => {
    try {
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const customer = await Customer.findOne({
            where: {
                password_reset_token: hashedToken,
                password_reset_expires: { [Op.gt]: new Date() },
            },
        });

        if (!customer) {
            return {
                EC: -1,
                EM: 'Token không hợp lệ hoặc đã hết hạn',
                DT: null,
            };
        }

        const sanitizedPassword = sanitizePassword(newPassword);
        const passwordValidation = validatePassword(sanitizedPassword);

        if (!passwordValidation.isValid) {
            return {
                EC: -1,
                EM: 'Mật khẩu không đủ mạnh',
                DT: { errors: passwordValidation.errors },
            };
        }

        const hashPassword = await bcrypt.hash(sanitizedPassword, saltRounds);

        await customer.update({
            password: hashPassword,
            password_reset_token: null,
            password_reset_expires: null,
            auth_provider:
                customer.auth_provider === 'google' ? 'mixed' : customer.auth_provider,
        });

        await tokenService.revokeAllUserTokens(customer.id, 'customer');

        return {
            EC: 0,
            EM: 'Đặt lại mật khẩu thành công',
            DT: null,
        };
    } catch (error) {
        logger.logError('Reset password error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getCustomerInfoService = async (userId) => {
    try {
        const customer = await Customer.findByPk(userId, {
            attributes: { exclude: ['password', 'password_reset_token', 'password_reset_expires'] },
        });

        if (!customer) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        return {
            EC: 0,
            EM: 'Lấy thông tin thành công',
            DT: {
                user: customer,
            },
        };
    } catch (error) {
        logger.logError('Get customer info error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createCustomerService,
    loginCustomerService,
    getAllCustomerService,
    updateCustomerService,
    deleteCustomerService,
    getCustomerByIdService,
    searchCustomerService,
    editInfoService,
    changePasswordService,
    refreshTokenService,
    logoutService,
    forgotPasswordService,
    resetPasswordService,
    getCustomerInfoService,
};
