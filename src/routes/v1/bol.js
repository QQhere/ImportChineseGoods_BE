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

const router = express.Router(); // /v1/api

// Tạo mã vận đơn mới - cần quyền warehouse_tq.create hoặc warehouse_vn.create
router.post(
    '/new',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.CREATE, PERMISSIONS.WAREHOUSE_VN.CREATE]),
    createBOL
);
// Xem vận đơn theo trạng thái - cần quyền warehouse_tq.view hoặc warehouse_vn.view
router.get(
    '/get/:status',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.VIEW, PERMISSIONS.WAREHOUSE_VN.VIEW]),
    getBOLsByStatus
);
// Tìm kiếm vận đơn - cần quyền warehouse_tq.view hoặc warehouse_vn.view
router.get(
    '/search',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.VIEW, PERMISSIONS.WAREHOUSE_VN.VIEW]),
    searchBOL
);
// Gán khách hàng cho vận đơn - cần quyền warehouse_tq.edit hoặc warehouse_vn.edit
router.post(
    '/assign/:customer_id',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.EDIT, PERMISSIONS.WAREHOUSE_VN.EDIT]),
    assignCustomer
);
// Cập nhật vận đơn - cần quyền warehouse_tq.edit hoặc warehouse_vn.edit
router.patch(
    '/:bol_code',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.EDIT, PERMISSIONS.WAREHOUSE_VN.EDIT]),
    updateBOL
);
// Hoàn tác vận đơn - cần quyền warehouse_tq.delete hoặc warehouse_vn.delete
router.delete(
    '/:bol_code',
    checkPermission([PERMISSIONS.WAREHOUSE_TQ.DELETE, PERMISSIONS.WAREHOUSE_VN.DELETE]),
    undoBOL
);

module.exports = router;
