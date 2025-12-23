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

const router = express.Router();

router.get('/', checkPermission(PERMISSIONS.DELIVERY.VIEW), getAllDeliveryNote);
router.post('/new', checkPermission(PERMISSIONS.DELIVERY.CREATE), createDeliveryNote);
router.get('/query', checkPermission(PERMISSIONS.DELIVERY.VIEW), queryDeliveryNote);
router.get('/:id', checkPermission(PERMISSIONS.DELIVERY.VIEW), getDeliveryNoteById);
router.patch('/cancel/:id', checkPermission(PERMISSIONS.DELIVERY.DELETE), cancelDeliveryNote);
router.patch('/export/:id', checkPermission(PERMISSIONS.DELIVERY.EXPORT), exportDeliveryNote);
router.patch('/pay/:id', checkPermission(PERMISSIONS.DELIVERY.EDIT), payDeliveryNote);
router.patch('/:id', checkPermission(PERMISSIONS.DELIVERY.EDIT), updateDeliveryNote);

module.exports = router;
