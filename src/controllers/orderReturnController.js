const orderReturnService = require('../services/orderReturnService');

/**
 * Tạo đơn hoàn tiền/trả hàng
 * POST /api/order-returns
 * Body: { order_id | consignment_id, type, refund_amount, reason, ... }
 */
const createOrderReturn = async (req, res) => {
    const user = req.user;
    const data = req.body;

    const result = await orderReturnService.createOrderReturnService(user, data);
    return res.status(200).json(result);
};

/**
 * Cập nhật trạng thái trả hàng (cho return_refund)
 * PUT /api/order-returns/:id/return-status
 */
const updateReturnStatus = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.updateReturnStatusService(user, id, data);
    return res.status(200).json(result);
};

/**
 * Kiểm tra hàng trả (cho return_refund)
 * PUT /api/order-returns/:id/inspect
 */
const inspectReturn = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.inspectReturnService(user, id, data);
    return res.status(200).json(result);
};

/**
 * Xử lý hoàn tiền
 * PUT /api/order-returns/:id/refund
 */
const processRefund = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.processRefundService(user, id, data);
    return res.status(200).json(result);
};

/**
 * Hủy đơn hoàn tiền/trả hàng
 * PUT /api/order-returns/:id/cancel
 */
const cancelOrderReturn = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.cancelOrderReturnService(user, id, data);
    return res.status(200).json(result);
};

/**
 * Lấy danh sách đơn hoàn tiền/trả hàng
 * GET /api/order-returns
 */
const queryOrderReturns = async (req, res) => {
    const user = req.user;
    const query = req.query;

    const result = await orderReturnService.queryOrderReturnsService(user, query);
    return res.status(200).json(result);
};

/**
 * Lấy chi tiết đơn hoàn tiền/trả hàng
 * GET /api/order-returns/:id
 */
const getOrderReturnById = async (req, res) => {
    const user = req.user;
    const { id } = req.params;

    const result = await orderReturnService.getOrderReturnByIdService(user, id);
    return res.status(200).json(result);
};

/**
 * Lấy đơn theo return_code
 * GET /api/order-returns/code/:returnCode
 */
const getOrderReturnByCode = async (req, res) => {
    const { returnCode } = req.params;

    const result = await orderReturnService.getOrderReturnByCodeService(returnCode);
    return res.status(200).json(result);
};

/**
 * Lấy thống kê đơn hoàn tiền/trả hàng
 * GET /api/order-returns/stats
 */
const getOrderReturnStats = async (req, res) => {
    const query = req.query;

    const result = await orderReturnService.getOrderReturnStatsService(query);
    return res.status(200).json(result);
};

/**
 * Customer: Lấy danh sách đơn hoàn/trả hàng của mình
 * GET /api/order-returns/customer
 */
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

/**
 * Customer: Cập nhật thông tin trả hàng
 * PUT /api/order-returns/:id/shipping-info
 */
const customerUpdateReturnInfo = async (req, res) => {
    const customerId = req.user.id;
    const { id } = req.params;
    const data = req.body;

    const result = await orderReturnService.customerUpdateReturnInfoService(customerId, id, data);
    return res.status(200).json(result);
};

/**
 * Customer: Xác nhận đã gửi hàng
 * PUT /api/order-returns/:id/confirm-shipped
 */
const customerConfirmShipped = async (req, res) => {
    const customerId = req.user.id;
    const { id } = req.params;

    const result = await orderReturnService.customerConfirmShippedService(customerId, id);
    return res.status(200).json(result);
};

/**
 * Lấy thông tin số tiền có thể hoàn cho một order/consignment
 * GET /api/order-returns/refundable-amount?entity_type=order&entity_id=xxx
 */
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
    // Customer APIs
    getCustomerOrderReturns,
    customerUpdateReturnInfo,
    customerConfirmShipped,
};
