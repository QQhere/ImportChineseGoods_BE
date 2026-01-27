const express = require('express');
const {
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
} = require('../../controllers/orderController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const {
    validateCreateOrder,
    validateUpdateOrder,
    validateAssignContractCode,
    validateAssignBOL,
    validatePagination,
} = require('../../middleware/validators/orderValidator');

const router = express.Router();

router.get('/', checkPermission(PERMISSIONS.ORDERS.VIEW), validatePagination, getAllOrder);
router.post('/new', checkRole('include', ['customer']), validateCreateOrder, createOrder);
router.get('/query', validatePagination, queryOrder);
router.get('/customer', checkRole('include', ['customer']), validatePagination, getOrderByCustomerId);
router.get('/:id', getOrderById);
router.patch('/cancel/:id', checkPermission(PERMISSIONS.ORDERS.CANCEL), cancelOrder);
router.patch('/customer-cancel/:id', checkRole('include', ['customer']), customerCancelOrder);
router.patch(
    '/assign-contract-code/:id',
    checkPermission(PERMISSIONS.ORDERS.EDIT),
    validateAssignContractCode,
    assignContractCode
);
router.patch('/assign-bol/:id', checkPermission(PERMISSIONS.ORDERS.EDIT), validateAssignBOL, assignBOL);
router.patch('/approve/:id', checkPermission(PERMISSIONS.ORDERS.APPROVE), approveOrder);
router.patch('/:id/destination-warehouse', checkRole('include', ['customer']), updateOrderDestinationWarehouse);
router.patch('/:id/source-warehouse', checkPermission(PERMISSIONS.ORDERS.EDIT), updateOrderSourceWarehouse);
router.patch('/:id', checkPermission(PERMISSIONS.ORDERS.EDIT), validateUpdateOrder, updateOrder);
router.post('/:id/confirm-payment', checkPermission(PERMISSIONS.TRANSACTIONS.APPROVE), confirmOrderPayment);
router.post('/:id/refund', checkPermission(PERMISSIONS.TRANSACTIONS.CREATE), createOrderRefund);
router.get(
    '/:id/payment-history',
    checkPermission([PERMISSIONS.ORDERS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW], { allowCustomer: true }),
    getOrderPaymentHistory
);
router.get(
    '/:id/refund-history',
    checkPermission([PERMISSIONS.ORDERS.VIEW, PERMISSIONS.TRANSACTIONS.VIEW]),
    getOrderRefundHistory
);
router.post('/:id/pay-from-balance', checkRole('include', ['customer']), customerPayFromBalance);
router.get('/:id/deposit-info', checkRole('include', ['customer']), getOrderDepositInfo);
router.post('/:id/deposit', checkRole('include', ['customer']), customerDepositOrder);

module.exports = router;
