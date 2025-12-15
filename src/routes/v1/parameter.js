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

const router = express.Router(); // /v1/api

// Public: xem tất cả tham số (cho customer xem tỷ giá, etc.)
router.get('/', getAllParameter);
// Tạo tham số mới - cần quyền parameters.edit
router.post(
    '/new',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    createParameter
);
// Cập nhật tham số - cần quyền parameters.edit
router.patch(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    updateParameter
);
// Xóa tham số - cần quyền parameters.edit
router.delete(
    '/:id',
    checkRole('include', ['admin']),
    checkPermission(PERMISSIONS.PARAMETERS.EDIT),
    deleteParameter
);
// Public: xem tham số theo type
router.get('/:type', getParameterByType);

module.exports = router;
