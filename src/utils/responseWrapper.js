/**
 * API Response Wrapper Utility
 * Standardizes API responses across the application
 */

const logger = require('../config/logger');

/**
 * Success Response
 * @param {Object} res - Express response object
 * @param {*} data - Response data
 * @param {string} message - Success message
 * @param {number} statusCode - HTTP status code (default: 200)
 */
const successResponse = (res, data = null, message = 'Success', statusCode = 200) => {
    return res.status(statusCode).json({
        EC: 0,
        EM: message,
        DT: data,
    });
};

/**
 * Error Response
 * @param {Object} res - Express response object
 * @param {string} message - Error message
 * @param {number} statusCode - HTTP status code (default: 400)
 * @param {*} errors - Detailed errors (optional)
 */
const errorResponse = (res, message = 'An error occurred', statusCode = 400, errors = null) => {
    const response = {
        EC: -1,
        EM: message,
        DT: errors,
    };

    // Log error if statusCode >= 500
    if (statusCode >= 500) {
        logger.error(`[ERROR] ${message}`, { errors, statusCode });
    }

    return res.status(statusCode).json(response);
};

/**
 * Created Response (201)
 */
const createdResponse = (res, data = null, message = 'Created successfully') => {
    return successResponse(res, data, message, 201);
};

/**
 * No Content Response (204)
 */
const noContentResponse = (res) => {
    return res.status(204).send();
};

/**
 * Bad Request Response (400)
 */
const badRequestResponse = (res, message = 'Bad request', errors = null) => {
    return errorResponse(res, message, 400, errors);
};

/**
 * Unauthorized Response (401)
 */
const unauthorizedResponse = (res, message = 'Unauthorized') => {
    return errorResponse(res, message, 401);
};

/**
 * Forbidden Response (403)
 */
const forbiddenResponse = (res, message = 'Forbidden') => {
    return errorResponse(res, message, 403);
};

/**
 * Not Found Response (404)
 */
const notFoundResponse = (res, message = 'Resource not found') => {
    return errorResponse(res, message, 404);
};

/**
 * Conflict Response (409)
 */
const conflictResponse = (res, message = 'Resource already exists') => {
    return errorResponse(res, message, 409);
};

/**
 * Validation Error Response (422)
 */
const validationErrorResponse = (res, errors) => {
    return errorResponse(res, 'Validation failed', 422, errors);
};

/**
 * Internal Server Error Response (500)
 */
const serverErrorResponse = (res, message = 'Internal server error', error = null) => {
    // Log detailed error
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

/**
 * Paginated Response
 * @param {Object} res - Express response object
 * @param {Array} data - Data array
 * @param {number} page - Current page
 * @param {number} pageSize - Items per page
 * @param {number} totalItems - Total items count
 * @param {string} message - Success message
 */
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

/**
 * Handle Service Response
 * Automatically sends appropriate HTTP response based on service result
 * @param {Object} res - Express response object
 * @param {Object} result - Service result with EC, EM, DT properties
 */
const handleServiceResponse = (res, result) => {
    if (!result || typeof result !== 'object') {
        return serverErrorResponse(res, 'Invalid service response');
    }

    const { EC, EM, DT, status } = result;

    // Determine status code
    let statusCode = status || 200;

    // If EC is error code, set appropriate status
    if (EC !== 0 && EC !== undefined) {
        if (!status) {
            // Default error status codes based on error message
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
