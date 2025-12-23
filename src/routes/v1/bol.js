const express = require('express');
const {
    createBOL,
    getBOLsByStatus,
    searchBOL,
    updateBOL,
    assignCustomer,
    deleteBOL,
    undoBOL,
} = require('../../controllers/bolController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

router.post(
    '/new',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.CREATE, PERMISSIONS.WAREHOUSE_VN.CREATE]),
    createBOL
);
router.get(
    '/get/:status',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.VIEW, PERMISSIONS.WAREHOUSE_VN.VIEW]),
    getBOLsByStatus
);
router.get(
    '/search',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.VIEW, PERMISSIONS.WAREHOUSE_VN.VIEW]),
    searchBOL
);
router.post(
    '/assign/:customer_id',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.EDIT, PERMISSIONS.WAREHOUSE_VN.EDIT]),
    assignCustomer
);
router.patch(
    '/:bol_code',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.EDIT, PERMISSIONS.WAREHOUSE_VN.EDIT]),
    updateBOL
);
router.delete(
    '/:bol_code',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.DELETE, PERMISSIONS.WAREHOUSE_VN.DELETE]),
    undoBOL
);

module.exports = router;
