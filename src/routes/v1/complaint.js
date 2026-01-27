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

const router = express.Router();

router.get('/', checkPermission(PERMISSIONS.COMPLAINTS.VIEW), validatePagination, getAllComplaint);
router.get(
    '/query',
    checkPermission(PERMISSIONS.COMPLAINTS.VIEW),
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
router.patch('/confirm/:id', checkPermission(PERMISSIONS.COMPLAINTS.EDIT), confirmProcess);
router.patch('/complete/:id', checkPermission(PERMISSIONS.COMPLAINTS.EDIT), completeComplaint);
router.patch(
    '/:id',
    checkPermission(PERMISSIONS.COMPLAINTS.EDIT),
    validateUpdateComplaint,
    updateComplaint
);
router.patch('/cancel/:id', checkPermission(PERMISSIONS.COMPLAINTS.DELETE), deleteComplaint);

router.get('/order/:orderId', checkPermission(PERMISSIONS.COMPLAINTS.VIEW, { allowCustomer: true }), getComplaintsByOrderId);
router.get(
    '/consignment/:consignmentId',
    checkPermission(PERMISSIONS.COMPLAINTS.VIEW),
    getComplaintsByConsignmentId
);

router.get('/:id', checkPermission(PERMISSIONS.COMPLAINTS.VIEW), getComplaintById);

module.exports = router;
