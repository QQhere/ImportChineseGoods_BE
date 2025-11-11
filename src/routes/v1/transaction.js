const express = require('express');
const {
    withdrawTransaction,
    createTransaction,
    getTransactionsByStatus,
    depositTransaction,
    approveTransaction,
    cancelTransaction,
    getAllTransation,
    getTransactionByCustomerId,
    queryTransaction
} = require('../../controllers/transactionController');
const checkRole = require('../../middleware/checkRole');
const { transactionLimiter } = require('../../middleware/rateLimiter');

const router = express.Router(); // /v1/api

router.get("/", checkRole('exclude', ['customer', 'warehouse']), getAllTransation);
router.get("/customer/:customerId", checkRole('exclude', ['warehouse']), getTransactionByCustomerId);
router.post("/withdraw", checkRole('include', ['customer']), transactionLimiter, withdrawTransaction);
router.post("/deposit/:orderId", checkRole('include', ['customer']), transactionLimiter, depositTransaction);
router.post("/approve/:id", checkRole('include', ['admin', 'accountant']), approveTransaction);
router.post("/cancel/:id", checkRole('exclude', ['warehouse']), cancelTransaction);
router.post("/new", checkRole('include', ['admin', 'accountant']), transactionLimiter, createTransaction);
router.get("/status/:status", checkRole('exclude', ['customer']), getTransactionsByStatus);
router.get("/query", checkRole('exclude', ['warehouse']), queryTransaction);

module.exports = router; 