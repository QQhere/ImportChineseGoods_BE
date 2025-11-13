const {
    getOverviewService,
    getAllCustomerService,
    getCustomerService,
    getOrderByCustomerService,
} = require('../services/adminDataService');
const { handleServiceResponse } = require('../utils/responseWrapper');

const getOverviewData = async (req, res) => {
    const result = await getOverviewService(req.user);
    return handleServiceResponse(res, result);
};

const getAllCustomerData = async (req, res) => {
    const result = await getAllCustomerService();
    return handleServiceResponse(res, result);
};

const getCustomer = async (req, res) => {
    const result = await getCustomerService(req.query);
    return handleServiceResponse(res, result);
};

const getOrderByCustomer = async (req, res) => {
    const result = await getOrderByCustomerService(req.query);
    return handleServiceResponse(res, result);
};

module.exports = {
    getOverviewData,
    getAllCustomerData,
    getCustomer,
    getOrderByCustomer,
};
