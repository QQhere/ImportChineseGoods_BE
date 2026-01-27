require('dotenv').config();

const bcrypt = require('bcrypt');
const sequelize = require('../config');
const Employee = sequelize.models.Employee;
const responseCodes = require('../utils/responseTypes');
const { Op, literal } = require('sequelize');
const { validatePassword, sanitizePassword } = require('../utils/passwordValidator');
const { SECURITY, PAGINATION } = require('../constants/businessRules');
const logger = require('../config/logger');
const tokenService = require('./tokenService');

const saltRounds = SECURITY.BCRYPT_SALT_ROUNDS;

const createEmployeeService = async (data) => {
    try {
        const employee = await Employee.findOne({ where: { email: data.email } });
        if (employee) {
            return responseCodes.EMAIL_EXISTS;
        }

        const employeePhone = await Employee.findOne({ where: { phone: data.phone } });
        if (employeePhone) {
            return responseCodes.PHONE_EXISTS;
        }

        const employeeUsername = await Employee.findOne({ where: { username: data.username } });
        if (employeeUsername) {
            return responseCodes.USERNAME_EXISTS;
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

        const result = await Employee.create({
            name: data.name,
            email: data.email,
            username: data.username,
            password: hashPassword,
            phone: data.phone,
            role: data.role,
        });
        return {
            ...responseCodes.REGISTER_SUCCESS,
            DT: {
                employee: result,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const loginEmployeeService = async (data, req) => {
    try {
        const employee = await Employee.findOne({
            where: { username: data.username, is_active: true },
        });
        if (!employee) {
            return responseCodes.INVALID_EMPLOYEE;
        }

        const match = await bcrypt.compare(data.password, employee.password);
        if (!match) {
            return responseCodes.INVALID_EMPLOYEE;
        }

        const { accessToken, refreshToken } = await tokenService.generateTokensForLogin(
            employee,
            'employee',
            req
        );

        return {
            ...responseCodes.LOGIN_SUCCESS,
            DT: {
                access_token: accessToken,
                refresh_token: refreshToken,
                user: {
                    id: employee.id,
                    name: employee.name,
                    username: employee.username,
                    role: employee.role,
                    avatar: employee.avatar,
                },
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllEmployeeService = async (page, pageSize) => {
    try {
        const employees = await Employee.findAndCountAll({
            attributes: { exclude: ['password', 'avatar'] },
            offset: (page - 1) * pageSize,
            limit: pageSize,
            where: {
                is_active: true,
            },
            order: [['update_at', 'DESC']],
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                employees,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateEmployeeService = async (id, data) => {
    try {
        const employee = await Employee.findOne({ where: { id } });
        if (!employee) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        await employee.update({ ...data });
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                employee,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteEmployeeService = async (id) => {
    try {
        const employee = await Employee.findOne({ where: { id }, attributes: ['is_active', 'id'] });
        if (!employee) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        await employee.update({
            is_active: !employee.is_active,
            where: { id },
        });
        return responseCodes.UPDATE_SUCCESS;
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getEmployeeByIdService = async (id, user) => {
    try {
        let employee;
        if (id === 'me') {
            employee = await Employee.findOne({
                where: { id: user.id },
                attributes: { exclude: ['password'] },
            });
        } else {
            employee = await Employee.findOne({
                where: { id },
                attributes: { exclude: ['password'] },
            });
        }

        if (!employee) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }
        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                employee,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const searchEmployeeService = async (query, page, pageSize) => {
    try {
        const conditions = {};

        if (query?.search) {
            conditions[Op.or] = [
                { email: { [Op.like]: `%${query.search}%` } },
                { id: { [Op.like]: `%${query.search}%` } },
                { phone: { [Op.like]: `%${query.search}%` } },
                { name: { [Op.like]: `%${query.search}%` } },
                { username: { [Op.like]: `%${query.search}%` } },
            ];
        }

        if (query?.role && query.role !== 'all') {
            conditions.role = query.role;
        }

        const employees = await Employee.findAndCountAll({
            offset: (page - 1) * pageSize,
            limit: pageSize,
            attributes: { exclude: ['password'] },
            where: conditions,
        });
        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                employees,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const changePasswordService = async (id, data) => {
    try {
        const employee = await Employee.findOne({ where: { id } });
        if (!employee) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        const match = await bcrypt.compare(data.oldPassword, employee.password);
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
        await employee.update({
            password: hashPassword,
        });
        return responseCodes.CHANGE_PASSWORD_SUCCESS;
    } catch (error) {
        logger.logError('Employee service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const editInfoService = async (data) => {
    try {
        const employee = await Employee.findOne({ where: { id: data.id } });
        if (!employee) {
            return responseCodes.ACCOUNT_NOT_FOUND;
        }

        if (data.email && data.email !== employee.email) {
            const emailExists = await Employee.findOne({ where: { email: data.email } });
            if (emailExists && emailExists.id !== data.id) {
                return responseCodes.EMAIL_EXISTS;
            }
        }

        if (data.phone && data.phone !== employee.phone) {
            const phoneExists = await Employee.findOne({ where: { phone: data.phone } });
            if (phoneExists && phoneExists.id !== data.id) {
                return responseCodes.PHONE_EXISTS;
            }
        }

        await employee.update(data);
        return {
            ...responseCodes.UPDATE_SUCCESS,
            DT: {
                employee,
            },
        };
    } catch (error) {
        logger.logError('Employee service error', error);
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
            logger.warn(`Token reuse detected for employee ${result.userId}. All sessions revoked.`);
            return {
                EC: -3,
                EM: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại trên tất cả thiết bị.',
                DT: {
                    tokenReuseDetected: true,
                    allSessionsRevoked: true,
                },
            };
        }

        if (result.userType !== 'employee') {
            return {
                EC: -1,
                EM: 'Token không hợp lệ cho loại người dùng này',
                DT: null,
            };
        }

        const employee = await Employee.findByPk(result.userId);

        if (!employee || !employee.is_active) {
            return {
                EC: -1,
                EM: 'Người dùng không tồn tại hoặc đã bị vô hiệu hóa',
                DT: null,
            };
        }

        const accessTokenPayload = {
            id: employee.id,
            name: employee.name,
            email: employee.email,
            username: employee.username,
            role: employee.role,
        };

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
        logger.logError('Employee refresh token error', error);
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
        logger.logError('Employee logout error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createEmployeeService,
    loginEmployeeService,
    getAllEmployeeService,
    updateEmployeeService,
    deleteEmployeeService,
    getEmployeeByIdService,
    searchEmployeeService,
    changePasswordService,
    editInfoService,
    refreshTokenService,
    logoutService,
};
