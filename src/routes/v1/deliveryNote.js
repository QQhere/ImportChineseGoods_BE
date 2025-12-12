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
const checkRole = require('../../middleware/checkRole');

const router = express.Router(); // /v1/api

router.all('*', checkRole('exclude', ['customer']));

router.get('/', getAllDeliveryNote);
router.post('/new', createDeliveryNote);
router.get('/query', queryDeliveryNote);
router.get('/:id', getDeliveryNoteById);
router.patch('/cancel/:id', cancelDeliveryNote);
router.patch('/export/:id', exportDeliveryNote);
router.patch('/pay/:id', payDeliveryNote);
router.patch('/:id', updateDeliveryNote);

module.exports = router;
