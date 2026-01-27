const {
    createOrderService,
    getAllOrderService,
    customerCancelOrderService,
    getOrderByCustomerIdService,
    assignContractCodeService,
    approveOrderService,
    assignBOLService,
    cancelOrderService,
    getOrderByIdService,
    queryOrderService,
    updateOrderService,
    updateOrderDestinationWarehouseService,
    updateOrderSourceWarehouseService,
    confirmOrderPaymentService,
    createOrderRefundService,
    getOrderPaymentHistoryService,
    getOrderRefundHistoryService,
    customerDepositOrderService,
    getOrderDepositInfoService,
} = require('../services/orderService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createOrder = async (req, res) => {
    if (!req.body.products || req.body.products.length === 0) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: products');
    }

    const result = await createOrderService(req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const getAllOrder = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getAllOrderService(page, pageSize);
    return handleServiceResponse(res, result);
};

const getOrderByCustomerId = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await getOrderByCustomerIdService(req.user.id, page, pageSize);
    return handleServiceResponse(res, result);
};

const getOrderById = async (req, res) => {
    const result = await getOrderByIdService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const queryOrder = async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 50;
    const result = await queryOrderService(req.user, req.query, page, pageSize);
    return handleServiceResponse(res, result);
};

const updateOrder = async (req, res) => {
    if (
        req.body?.purchase_fee < 0 ||
        req.body?.china_shipping_fee < 0 ||
        req.body?.weight < 0 ||
        req.body?.incurred_fee < 0 ||
        req.body?.counting_fee < 0 ||
        req.body?.packing_fee < 0 ||
        req.body?.actual_payment_amount < 0 ||
        req.body?.shipping_discount < 0 ||
        req.body?.shipping_discount > 100 ||
        req.body?.purchase_discount < 0 ||
        req.body?.purchase_discount > 100 ||
        req.body.status ||
        req.body.contract_code
    ) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }
    const result = await updateOrderService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const cancelOrder = async (req, res) => {
    const result = await cancelOrderService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const customerCancelOrder = async (req, res) => {
    const result = await customerCancelOrderService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const assignContractCode = async (req, res) => {
    const result = await assignContractCodeService(req.user, req.params.id, req.body.contract_code);
    return handleServiceResponse(res, result);
};

const assignBOL = async (req, res) => {
    const result = await assignBOLService(req.user, req.params.id, req.body.bol_code);
    return handleServiceResponse(res, result);
};

const approveOrder = async (req, res) => {
    const result = await approveOrderService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

const updateOrderDestinationWarehouse = async (req, res) => {
    const { warehouse_id } = req.body;
    if (!warehouse_id) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: warehouse_id');
    }

    const result = await updateOrderDestinationWarehouseService(
        req.user,
        req.params.id,
        warehouse_id
    );
    return handleServiceResponse(res, result);
};

const updateOrderSourceWarehouse = async (req, res) => {
    const { warehouse_id } = req.body;
    if (!warehouse_id) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc: warehouse_id');
    }

    const result = await updateOrderSourceWarehouseService(req.user, req.params.id, warehouse_id);
    return handleServiceResponse(res, result);
};

const confirmOrderPayment = async (req, res) => {
    const { amount, payment_method, record_date, content, notes } = req.body;

    if (!amount || amount <= 0) {
        return badRequestResponse(res, 'Số tiền thanh toán không hợp lệ');
    }

    const result = await confirmOrderPaymentService(req.user, req.params.id, {
        amount,
        payment_method,
        record_date,
        content,
        notes,
    });
    return handleServiceResponse(res, result);
};

const createOrderRefund = async (req, res) => {
    const { amount, reason, record_date, content, notes } = req.body;

    if (!amount || amount <= 0) {
        return badRequestResponse(res, 'Số tiền hoàn không hợp lệ');
    }

    const result = await createOrderRefundService(req.user, req.params.id, {
        amount,
        reason,
        record_date,
        content,
        notes,
    });
    return handleServiceResponse(res, result);
};

const getOrderPaymentHistory = async (req, res) => {
    const result = await getOrderPaymentHistoryService(req.params.id, req.user);
    return handleServiceResponse(res, result);
};

const getOrderRefundHistory = async (req, res) => {
    const result = await getOrderRefundHistoryService(req.params.id);
    return handleServiceResponse(res, result);
};

const customerPayFromBalance = async (req, res) => {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
        return badRequestResponse(res, 'Số tiền thanh toán không hợp lệ');
    }

    const result = await confirmOrderPaymentService(req.user, req.params.id, {
        amount,
        payment_method: 'balance',
        record_date: new Date(),
        content: `Thanh toán từ ví - Đơn hàng ${req.params.id}`,
        notes: 'Khách hàng tự thanh toán từ ví',
        isCustomerPayment: true,
    });
    return handleServiceResponse(res, result);
};

const customerDepositOrder = async (req, res) => {
    const { amount } = req.body;
    const result = await customerDepositOrderService(req.user, req.params.id, amount);
    return handleServiceResponse(res, result);
};

const getOrderDepositInfo = async (req, res) => {
    const result = await getOrderDepositInfoService(req.user, req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createOrder,
    getAllOrder,
    getOrderByCustomerId,
    getOrderById,
    queryOrder,
    updateOrder,
    cancelOrder,
    customerCancelOrder,
    assignContractCode,
    assignBOL,
    approveOrder,
    updateOrderDestinationWarehouse,
    updateOrderSourceWarehouse,
    confirmOrderPayment,
    createOrderRefund,
    getOrderPaymentHistory,
    getOrderRefundHistory,
    customerPayFromBalance,
    customerDepositOrder,
    getOrderDepositInfo,
};
