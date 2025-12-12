const express = require('express');
const {
    createComplaint,
    getAllComplaint,
    queryComplaint,
    getComplaintsByCustomerId,
    updateComplaint,
    deleteComplaint,
    confirmProcess,
    getComplaintsByOrderId,
    getComplaintsByConsignmentId,
    getComplaintById,
    completeComplaint,
} = require('../../controllers/complaintController');
const checkRole = require('../../middleware/checkRole');
const {
    validateCreateComplaint,
    validateUpdateComplaint,
    validatePagination,
} = require('../../middleware/validators/complaintValidator');

const router = express.Router(); // /v1/api

router.get(
    '/',
    checkRole('exclude', ['customer', 'warehouse']),
    validatePagination,
    getAllComplaint
);
router.get(
    '/query',
    checkRole('exclude', ['customer', 'warehouse']),
    validatePagination,
    queryComplaint
);
router.post('/new', checkRole('include', ['customer']), validateCreateComplaint, createComplaint);
router.get(
    '/customer',
    checkRole('include', ['customer']),
    validatePagination,
    getComplaintsByCustomerId
);
router.patch('/confirm/:id', checkRole('exclude', ['customer', 'warehouse']), confirmProcess);
router.patch('/complete/:id', checkRole('exclude', ['customer', 'warehouse']), completeComplaint);
router.patch(
    '/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateUpdateComplaint,
    updateComplaint
);
router.patch('/cancel/:id', checkRole('exclude', ['warehouse']), deleteComplaint);

// Lấy khiếu nại theo order/consignment
router.get('/order/:orderId', checkRole('exclude', ['warehouse']), getComplaintsByOrderId);
router.get('/consignment/:consignmentId', checkRole('exclude', ['warehouse']), getComplaintsByConsignmentId);

// Lấy chi tiết khiếu nại - đặt cuối cùng để tránh conflict với các route khác
router.get('/:id', checkRole('exclude', ['warehouse']), getComplaintById);

module.exports = router;
