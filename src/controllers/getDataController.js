const {
    getOverviewService,
    getOrderDepositService,
    getDepositInfoService,
    getComplaintOrderService,
} = require('../services/getDataService');
const { handleServiceResponse } = require('../utils/responseWrapper');

const getOverviewData = async (req, res) => {
    const result = await getOverviewService(req.user);
    return handleServiceResponse(res, result);
};

const getOrderDepositData = async (req, res) => {
    const result = await getOrderDepositService(req.user.id);
    return handleServiceResponse(res, result);
};

const getDepositInfoData = async (req, res) => {
    const result = await getDepositInfoService();
    return handleServiceResponse(res, result);
};

const getComplaintOrderData = async (req, res) => {
    const result = await getComplaintOrderService(req.user.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    getOverviewData,
    getOrderDepositData,
    getDepositInfoData,
    getComplaintOrderData,
};
