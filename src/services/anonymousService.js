require('dotenv').config();

const sequelize = require('../config');
const AnonymousConsignment = sequelize.models.AnonymousConsignment;
const responseCodes = require('../utils/responseTypes');
const logger = require('../config/logger');

const createAnonymousService = async (user, data) => {
    try {
        const result = await AnonymousConsignment.create(data, { user });
        return {
            ...responseCodes.CREATE_ORDER_SUCCESS,
            anonymous: result,
        };
    } catch (error) {
        logger.logError('Anonymous service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const getAllAnonymousService = async (page, pageSize) => {
    try {
        const results = await AnonymousConsignment.findAndCountAll({
            order: [['update_at', 'DESC']],
            offset: (page - 1) * pageSize,
            limit: pageSize,
        });

        return {
            ...responseCodes.GET_DATA_SUCCESS,
            DT: {
                anonymouss: results,
            },
        };
    } catch (error) {
        logger.logError('Anonymous service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const updateAnonymousService = async (user, id, data) => {
    try {
        const anonymous = await AnonymousConsignment.findOne({ where: { id } });
        if (!anonymous) {
            return responseCodes.NOT_FOUND;
        }
        await anonymous.update(data, { user });
        return {
            ...responseCodes.UPDATE_SUCCESS,
            anonymous,
        };
    } catch (error) {
        logger.logError('Anonymous service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

const deleteAnonymousService = async (id) => {
    try {
        const anonymous = await AnonymousConsignment.findOne({ where: { id } });
        if (!anonymous) {
            return responseCodes.NOT_FOUND;
        }
        await anonymous.destroy();
        return responseCodes.DELETE_ORDER_SUCCESS;
    } catch (error) {
        logger.logError('Anonymous service error', error);
        return responseCodes.SERVER_ERROR;
    }
};

module.exports = {
    createAnonymousService,
    getAllAnonymousService,
    updateAnonymousService,
    deleteAnonymousService,
};
