const {
    revenueStatisticsService,
    profitStatisticsService,
    debtStatisticsService,
    getOrderService,
    cashbookStatisticsService,
} = require('../services/statisticsService');
const { handleServiceResponse } = require('../utils/responseWrapper');

const getOrder = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getOrderService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const getRevenueStatistics = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await revenueStatisticsService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const getProfitStatistics = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await profitStatisticsService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const getDebtStatistics = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await debtStatisticsService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const getCashbookStatistics = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;

    const result = await cashbookStatisticsService(req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

module.exports = {
    getOrder,
    getRevenueStatistics,
    getProfitStatistics,
    getDebtStatistics,
    getCashbookStatistics,
};
