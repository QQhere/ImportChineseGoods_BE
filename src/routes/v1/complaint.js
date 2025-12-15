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
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');
const {
    validateCreateComplaint,
    validateUpdateComplaint,
    validatePagination,
} = require('../../middleware/validators/complaintValidator');

const router = express.Router(); // /v1/api

// Employee: xem tất cả khiếu nại - cần quyền complaints.view
router.get('/', checkPermission(PERMISSIONS.COMPLAINTS.VIEW), validatePagination, getAllComplaint);
// Employee: tìm kiếm khiếu nại - cần quyền complaints.view
router.get(
    '/query',
    checkPermission(PERMISSIONS.COMPLAINTS.VIEW),
    validatePagination,
    queryComplaint
);
// Customer: tạo khiếu nại mới
router.post('/new', checkRole('include', ['customer']), validateCreateComplaint, createComplaint);
// Customer: xem khiếu nại của mình
router.get(
    '/customer',
    checkRole('include', ['customer']),
    validatePagination,
    getComplaintsByCustomerId
);
// Employee: xác nhận xử lý khiếu nại - cần quyền complaints.edit
router.patch('/confirm/:id', checkPermission(PERMISSIONS.COMPLAINTS.EDIT), confirmProcess);
// Employee: hoàn thành khiếu nại - cần quyền complaints.edit
router.patch('/complete/:id', checkPermission(PERMISSIONS.COMPLAINTS.EDIT), completeComplaint);
// Employee: cập nhật khiếu nại - cần quyền complaints.edit
router.patch(
    '/:id',
    checkPermission(PERMISSIONS.COMPLAINTS.EDIT),
    validateUpdateComplaint,
    updateComplaint
);
// Hủy khiếu nại - cần quyền complaints.delete
router.patch('/cancel/:id', checkPermission(PERMISSIONS.COMPLAINTS.DELETE), deleteComplaint);

// Lấy khiếu nại theo order/consignment - cần quyền complaints.view
router.get('/order/:orderId', checkPermission(PERMISSIONS.COMPLAINTS.VIEW), getComplaintsByOrderId);
router.get(
    '/consignment/:consignmentId',
    checkPermission(PERMISSIONS.COMPLAINTS.VIEW),
    getComplaintsByConsignmentId
);

// Lấy chi tiết khiếu nại - đặt cuối cùng để tránh conflict với các route khác
router.get('/:id', checkPermission(PERMISSIONS.COMPLAINTS.VIEW), getComplaintById);

module.exports = router;
