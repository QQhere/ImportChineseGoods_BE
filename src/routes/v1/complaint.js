const express = require('express');
const {
    createComplaint,
    getAllComplaint,
    queryComplaint,
    getComplaintsByCustomerId,
    updateComplaint,
    deleteComplaint,
    confirmProcess,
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
router.patch(
    '/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateUpdateComplaint,
    updateComplaint
);
router.patch('/cancel/:id', checkRole('exclude', ['warehouse']), deleteComplaint);

module.exports = router;
