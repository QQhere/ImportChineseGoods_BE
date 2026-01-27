const express = require('express');
const {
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
    // Customer APIs
    getCustomerOrderReturns,
    getCustomerOrderReturnById,
    customerUpdateReturnInfo,
    customerConfirmShipped,
} = require('../../controllers/orderReturnController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get('/customer', checkRole('include', ['customer']), getCustomerOrderReturns);
router.get('/customer/:id', checkRole('include', ['customer']), getCustomerOrderReturnById);
router.put('/:id/shipping-info', checkRole('include', ['customer']), customerUpdateReturnInfo);
router.put('/:id/confirm-shipped', checkRole('include', ['customer']), customerConfirmShipped);

router.get('/stats', checkPermission(PERMISSIONS.RETURNS.VIEW), getOrderReturnStats);
router.get('/refundable-amount', checkPermission(PERMISSIONS.RETURNS.VIEW), getRefundableAmount);
router.get('/', checkPermission(PERMISSIONS.RETURNS.VIEW, { allowCustomer: true }), queryOrderReturns);
router.get('/code/:returnCode', getOrderReturnByCode);
router.get('/:id', checkPermission(PERMISSIONS.RETURNS.VIEW), getOrderReturnById);

router.post('/', checkPermission(PERMISSIONS.RETURNS.CREATE), createOrderReturn);
router.put('/:id/info', checkPermission(PERMISSIONS.RETURNS.EDIT), updateOrderReturnInfo);
router.put('/:id/return-status', checkPermission(PERMISSIONS.RETURNS.EDIT), updateReturnStatus);
router.put('/:id/inspect', checkPermission(PERMISSIONS.RETURNS.APPROVE), inspectReturn);
router.put(
    '/:id/refund',
    checkPermission([PERMISSIONS.RETURNS.APPROVE, PERMISSIONS.TRANSACTIONS.CREATE], {
        requireAll: true,
    }),
    processRefund
);
router.put('/:id/cancel', checkPermission(PERMISSIONS.RETURNS.DELETE), cancelOrderReturn);

module.exports = router;
