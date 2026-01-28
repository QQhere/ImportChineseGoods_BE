const express = require('express');
const {
    createProduct,
    getProductsByCustomerId,
    updateProductOrder,
    updateProduct,
    deleteProduct,
} = require('../../controllers/productController');
const checkRole = require('../../middleware/checkRole');
const { validateCreateProduct, validateUpdateProductOrder } = require('../../middleware/validators/orderValidator');

const router = express.Router();

router.post('/new', checkRole('include', ['customer']), validateCreateProduct, createProduct);
router.get('/', checkRole('include', ['customer']), getProductsByCustomerId);
router.patch(
    '/update-order/:id',
    checkRole('exclude', ['customer', 'warehouse']),
    validateUpdateProductOrder,
    updateProductOrder
);
router.patch('/:id', checkRole('include', ['customer']), updateProduct);
router.delete('/:id', checkRole('include', ['customer']), deleteProduct);

module.exports = router;
