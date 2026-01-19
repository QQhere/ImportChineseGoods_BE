const {
    getOverviewService,
    getAllCustomerService,
    getAllEmployeeService,
    getCustomerService,
    getOrderByCustomerService,
    getChartDataService,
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

const getAllEmployeeData = async (req, res) => {
    const result = await getAllEmployeeService();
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

const getChartData = async (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const result = await getChartDataService(days);
    return handleServiceResponse(res, result);
};

module.exports = {
    getOverviewData,
    getAllCustomerData,
    getAllEmployeeData,
    getCustomer,
    getOrderByCustomer,
    getChartData,
};
