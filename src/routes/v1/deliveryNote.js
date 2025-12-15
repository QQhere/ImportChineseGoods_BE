const express = require('express');
const {
    createDeliveryNote,
    getAllDeliveryNote,
    getDeliveryNoteById,
    queryDeliveryNote,
    updateDeliveryNote,
    cancelDeliveryNote,
    exportDeliveryNote,
    payDeliveryNote,
} = require('../../controllers/deliveryNoteController');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router(); // /v1/api

// Xem tất cả phiếu giao hàng - cần quyền delivery.view
router.get('/', checkPermission(PERMISSIONS.DELIVERY.VIEW), getAllDeliveryNote);
// Tạo phiếu giao hàng mới - cần quyền delivery.create
router.post('/new', checkPermission(PERMISSIONS.DELIVERY.CREATE), createDeliveryNote);
// Tìm kiếm phiếu giao hàng - cần quyền delivery.view
router.get('/query', checkPermission(PERMISSIONS.DELIVERY.VIEW), queryDeliveryNote);
// Xem chi tiết phiếu giao hàng - cần quyền delivery.view
router.get('/:id', checkPermission(PERMISSIONS.DELIVERY.VIEW), getDeliveryNoteById);
// Hủy phiếu giao hàng - cần quyền delivery.delete
router.patch('/cancel/:id', checkPermission(PERMISSIONS.DELIVERY.DELETE), cancelDeliveryNote);
// Xuất phiếu giao hàng - cần quyền delivery.export
router.patch('/export/:id', checkPermission(PERMISSIONS.DELIVERY.EXPORT), exportDeliveryNote);
// Thanh toán phiếu giao hàng - cần quyền delivery.edit
router.patch('/pay/:id', checkPermission(PERMISSIONS.DELIVERY.EDIT), payDeliveryNote);
// Cập nhật phiếu giao hàng - cần quyền delivery.edit
router.patch('/:id', checkPermission(PERMISSIONS.DELIVERY.EDIT), updateDeliveryNote);

module.exports = router;
