const orderReturnService = require('../services/orderReturnService');

const createOrderReturn = async (req, res) => {
    const user = req.user;
    const data = req.body;

    const result = await orderReturnService.createOrderReturnService(user, data);
    return res.status(200).json(result);
};

const updateReturnStatus = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.updateReturnStatusService(user, id, data);
    return res.status(200).json(result);
};

const inspectReturn = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.inspectReturnService(user, id, data);
    return res.status(200).json(result);
};

const processRefund = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.processRefundService(user, id, data);
    return res.status(200).json(result);
};

const cancelOrderReturn = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.cancelOrderReturnService(user, id, data);
    return res.status(200).json(result);
};

const queryOrderReturns = async (req, res) => {
    const user = req.user;
    const query = req.query;

    const result = await orderReturnService.queryOrderReturnsService(user, query);
    return res.status(200).json(result);
};

const getOrderReturnById = async (req, res) => {
    const user = req.user;
    const { id } = req.params;

    const result = await orderReturnService.getOrderReturnByIdService(user, id);
    return res.status(200).json(result);
};

const getOrderReturnByCode = async (req, res) => {
    const { returnCode } = req.params;

    const result = await orderReturnService.getOrderReturnByCodeService(returnCode);
    return res.status(200).json(result);
};

const getOrderReturnStats = async (req, res) => {
    const query = req.query;

    const result = await orderReturnService.getOrderReturnStatsService(query);
    return res.status(200).json(result);
};

const getCustomerOrderReturns = async (req, res) => {
    const customerId = req.user.id;
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;

    const result = await orderReturnService.getCustomerOrderReturnsService(
        customerId,
        page,
        pageSize
    );
    return res.status(200).json(result);
};

const getCustomerOrderReturnById = async (req, res) => {
    const customerId = req.user.id;
    const { id } = req.params;

    const result = await orderReturnService.getCustomerOrderReturnByIdService(customerId, id);
    return res.status(200).json(result);
};

const customerUpdateReturnInfo = async (req, res) => {
    const customerId = req.user.id;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.customerUpdateReturnInfoService(customerId, id, data);
    return res.status(200).json(result);
};

const customerConfirmShipped = async (req, res) => {
    const customerId = req.user.id;
    const { id } = req.params;

    const result = await orderReturnService.customerConfirmShippedService(customerId, id);
    return res.status(200).json(result);
};

const getRefundableAmount = async (req, res) => {
    const { entity_type, entity_id } = req.query;

    if (!entity_type || !entity_id) {
        return res.status(200).json({
            EC: 1,
            EM: 'Cần cung cấp entity_type và entity_id',
        });
    }

    const result = await orderReturnService.getRefundableAmountService(entity_type, entity_id);
    return res.status(200).json(result);
};

const updateOrderReturnInfo = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.updateOrderReturnInfoService(user, id, data);
    return res.status(200).json(result);
};

module.exports = {
    createOrderReturn,
    updateReturnStatus,
    inspectReturn,
    processRefund,
    cancelOrderReturn,
    queryOrderReturns,
    getOrderReturnById,
    getOrderReturnByCode,
    getOrderReturnStats,
    getRefundableAmount,
    updateOrderReturnInfo,
    getCustomerOrderReturns,
    getCustomerOrderReturnById,
    customerUpdateReturnInfo,
    customerConfirmShipped,
};
