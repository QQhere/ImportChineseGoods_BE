require('dotenv').config();
const sequelize = require('../config');
const Customer = sequelize.models.Customer;
const OAuthAccount = sequelize.models.OAuthAccount;
const logger = require('../config/logger');
const tokenService = require('./tokenService');

const generateCustomerId = async () => {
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

    return newId;
};

const findOrCreateOAuthUser = async (data) => {
    const transaction = await sequelize.transaction();

    try {
        const { provider, providerId, email, name, avatar, accessToken, refreshToken, profileData } =
            data;

        let oauthAccount = await OAuthAccount.findOne({
            where: {
                provider,
                provider_user_id: providerId,
            },
            include: [{ model: Customer, as: 'customer' }],
            transaction,
        });

        if (oauthAccount) {
            await oauthAccount.update(
                {
                    access_token: accessToken,
                    refresh_token: refreshToken,
                    profile_data: profileData,
                },
                { transaction }
            );

            await oauthAccount.customer.update(
                {
                    last_login_at: new Date(),
                    email_verified: true,
                },
                { transaction }
            );

            await transaction.commit();

            return {
                success: true,
                customer: oauthAccount.customer,
                isNewUser: false,
            };
        }

        let customer = null;
        if (email) {
            customer = await Customer.findOne({
                where: { email },
                transaction,
            });
        }

        if (customer) {
            oauthAccount = await OAuthAccount.create(
                {
                    customer_id: customer.id,
                    provider,
                    provider_user_id: providerId,
                    email,
                    access_token: accessToken,
                    refresh_token: refreshToken,
                    profile_data: profileData,
                },
                { transaction }
            );

            await customer.update(
                {
                    auth_provider: customer.auth_provider === 'local' ? 'mixed' : customer.auth_provider,
                    email_verified: true,
                    last_login_at: new Date(),
                    avatar: customer.avatar || avatar,
                },
                { transaction }
            );

            await transaction.commit();

            return {
                success: true,
                customer,
                isNewUser: false,
                linked: true,
            };
        }

        const customerId = await generateCustomerId();

        customer = await Customer.create(
            {
                id: customerId,
                name: name || 'Google User',
                email,
                phone: null,
                password: null,
                auth_provider: provider,
                email_verified: true,
                avatar,
                last_login_at: new Date(),
            },
            { transaction }
        );

        oauthAccount = await OAuthAccount.create(
            {
                customer_id: customer.id,
                provider,
                provider_user_id: providerId,
                email,
                access_token: accessToken,
                refresh_token: refreshToken,
                profile_data: profileData,
            },
            { transaction }
        );

        await transaction.commit();

        return {
            success: true,
            customer,
            isNewUser: true,
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('OAuth findOrCreateUser error', error);
        return {
            success: false,
            message: 'Lỗi xử lý đăng nhập OAuth',
            error: error.message,
        };
    }
};

const findUserById = async (id, type) => {
    if (type === 'customer') {
        return await Customer.findByPk(id, {
            attributes: { exclude: ['password'] },
        });
    }
    return null;
};

const linkOAuthAccount = async (customerId, oauthData) => {
    const transaction = await sequelize.transaction();

    try {
        const { provider, providerId, email, accessToken, refreshToken, profileData } = oauthData;

        const existingOAuth = await OAuthAccount.findOne({
            where: {
                provider,
                provider_user_id: providerId,
            },
            transaction,
        });

        if (existingOAuth) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Tài khoản này đã được liên kết với người dùng khác',
            };
        }

        const customer = await Customer.findByPk(customerId, { transaction });
        if (!customer) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Không tìm thấy tài khoản',
            };
        }

        await OAuthAccount.create(
            {
                customer_id: customerId,
                provider,
                provider_user_id: providerId,
                email,
                access_token: accessToken,
                refresh_token: refreshToken,
                profile_data: profileData,
            },
            { transaction }
        );

        if (customer.auth_provider === 'local') {
            await customer.update({ auth_provider: 'mixed' }, { transaction });
        }

        await transaction.commit();

        return {
            success: true,
            message: 'Liên kết tài khoản thành công',
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Link OAuth account error', error);
        return {
            success: false,
            message: 'Lỗi liên kết tài khoản',
            error: error.message,
        };
    }
};

const unlinkOAuthAccount = async (customerId, provider) => {
    const transaction = await sequelize.transaction();

    try {
        const customer = await Customer.findByPk(customerId, {
            include: [{ model: OAuthAccount, as: 'oauthAccounts' }],
            transaction,
        });

        if (!customer) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Không tìm thấy tài khoản',
            };
        }

        if (!customer.password && customer.oauthAccounts.length <= 1) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Không thể hủy liên kết. Vui lòng đặt mật khẩu trước.',
            };
        }

        const deleted = await OAuthAccount.destroy({
            where: {
                customer_id: customerId,
                provider,
            },
            transaction,
        });

        if (deleted === 0) {
            await transaction.rollback();
            return {
                success: false,
                message: 'Không tìm thấy liên kết OAuth',
            };
        }

        const remainingOAuth = await OAuthAccount.count({
            where: { customer_id: customerId },
            transaction,
        });

        if (remainingOAuth === 0 && customer.password) {
            await customer.update({ auth_provider: 'local' }, { transaction });
        }

        await transaction.commit();

        return {
            success: true,
            message: 'Hủy liên kết thành công',
        };
    } catch (error) {
        await transaction.rollback();
        logger.logError('Unlink OAuth account error', error);
        return {
            success: false,
            message: 'Lỗi hủy liên kết',
            error: error.message,
        };
    }
};

const getLinkedProviders = async (customerId) => {
    try {
        const oauthAccounts = await OAuthAccount.findAll({
            where: { customer_id: customerId },
            attributes: ['provider', 'email', 'created_at'],
        });

        return {
            success: true,
            providers: oauthAccounts.map((acc) => ({
                provider: acc.provider,
                email: acc.email,
                linked_at: acc.created_at,
            })),
        };
    } catch (error) {
        logger.logError('Get linked providers error', error);
        return {
            success: false,
            message: 'Lỗi lấy thông tin liên kết',
            providers: [],
        };
    }
};

const generateOAuthTokens = async (customer, req) => {
    return await tokenService.generateTokensForLogin(customer, 'customer', req);
};

module.exports = {
    findOrCreateOAuthUser,
    findUserById,
    linkOAuthAccount,
    unlinkOAuthAccount,
    getLinkedProviders,
    generateOAuthTokens,
    generateCustomerId,
};
