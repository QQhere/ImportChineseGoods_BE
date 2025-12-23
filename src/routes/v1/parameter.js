const express = require('express');
const {
    createParameter,
    getAllParameter,
    getParameterByType,
    updateParameter,
    deleteParameter,
} = require('../../controllers/parameterController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.get('/', getAllParameter);
router.post(
    '/new',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    createParameter
);
router.patch(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    updateParameter
);
router.delete(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    deleteParameter
);
router.get('/:type', getParameterByType);

module.exports = router;
