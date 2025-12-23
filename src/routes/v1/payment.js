const express = require('express');
const {
    createPayment,
    handleIpn,
    handleCallback,
    checkStatus,
    getMyTransactions,
} = require('../../controllers/momoController');
const checkRole = require('../../middleware/checkRole');
const { transactionLimiter } = require('../../middleware/rateLimiter');

const router = express.Router();

router.post('/momo/create', checkRole('include', ['customer']), transactionLimiter, createPayment);
router.post('/momo/ipn', handleIpn);
router.get('/momo/callback', handleCallback);
router.get('/momo/status/:orderId', checkRole('include', ['customer']), checkStatus);
router.get('/momo/my-transactions', checkRole('include', ['customer']), getMyTransactions);

module.exports = router;
