const logger = require('../config/logger');

const successResponse = (res, data = null, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
        EC: 0,
        EM: message,
        DT: data,
    });
};

const errorResponse = (res, message = 'An error occurred', statusCode = 400, errors = null) => {
    const response = {
        EC: -1,
        EM: message,
        DT: errors,
    };

    if (statusCode >= 500) {
        logger.error(`[ERROR] ${message}`, { errors, statusCode });
    }

    return res.status(statusCode).json(response);
};

const createdResponse = (res, data = null, message = 'Created successfully') => {
    return successResponse(res, data, message, 201);
};

const noContentResponse = (res) => {
    return res.status(204).send();
};

const badRequestResponse = (res, message = 'Bad request', errors = null) => {
    return errorResponse(res, message, 400, errors);
};

const unauthorizedResponse = (res, message = 'Unauthorized') => {
    return errorResponse(res, message, 401);
};

const forbiddenResponse = (res, message = 'Forbidden') => {
    return errorResponse(res, message, 403);
};

const notFoundResponse = (res, message = 'Resource not found') => {
    return errorResponse(res, message, 404);
};

const conflictResponse = (res, message = 'Resource already exists') => {
    return errorResponse(res, message, 409);
};

const validationErrorResponse = (res, errors) => {
    return errorResponse(res, 'Validation failed', 422, errors);
};

const serverErrorResponse = (res, message = 'Internal server error', error = null) => {
    if (error) {
        logger.logError(message, error);
    }

    return errorResponse(
        res,
        process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
        500,
        process.env.NODE_ENV === 'production' ? null : error
    );
};

const paginatedResponse = (res, data, page, pageSize, totalItems, message = 'Success') => {
    const totalPages = Math.ceil(totalItems / pageSize);

    return res.status(200).json({
        EC: 0,
        EM: message,
        DT: {
            rows: data,
            pagination: {
                page,
                pageSize,
                totalItems,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
        },
    });
};

const handleServiceResponse = (res, result) => {
    if (!result || typeof result !== 'object') {
        return serverErrorResponse(res, 'Invalid service response');
    }

    const { EC, EM, DT, status } = result;

    let statusCode = status || 200;

    if (EC !== 0 && EC !== undefined) {
        if (!status) {
            if (EM.includes('không tồn tại') || EM.includes('not found')) {
                statusCode = 404;
            } else if (EM.includes('đã tồn tại') || EM.includes('already exists')) {
                statusCode = 409;
            } else if (EM.includes('không đủ quyền') || EM.includes('unauthorized')) {
                statusCode = 403;
            } else if (EM.includes('không hợp lệ') || EM.includes('invalid')) {
                statusCode = 400;
            } else {
                statusCode = 400;
            }
        }

        return errorResponse(res, EM, statusCode, DT);
    }

    return successResponse(res, DT, EM, statusCode);
};

module.exports = {
    successResponse,
    errorResponse,
    createdResponse,
    noContentResponse,
    badRequestResponse,
    unauthorizedResponse,
    forbiddenResponse,
    notFoundResponse,
    conflictResponse,
    validationErrorResponse,
    serverErrorResponse,
    paginatedResponse,
    handleServiceResponse,
};
