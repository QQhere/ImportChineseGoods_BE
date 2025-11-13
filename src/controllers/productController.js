const {
    createProductService,
    getProductsByCustomerIdService,
    updateProductInOrderService,
    updateProductService,
    deleteProductService,
} = require('../services/productService');
const { handleServiceResponse, badRequestResponse } = require('../utils/responseWrapper');

const createProduct = async (req, res) => {
    const { name, shop, quantity, price, description, link, image_url, note } = req.body;
    if (!name || !shop || !quantity || !price || !description || !link) {
        return badRequestResponse(res, 'Thiếu thông tin bắt buộc');
    }

    const result = await createProductService(req.user.id, req.body);
    return handleServiceResponse(res, result);
};

const getProductsByCustomerId = async (req, res) => {
    const shopLimit = parseInt(req.query.shopLimit) || 50;
    const productLimit = parseInt(req.query.productLimit) || 50;
    const result = await getProductsByCustomerIdService(req.user.id, shopLimit, productLimit);
    return handleServiceResponse(res, result);
};

const updateProduct = async (req, res) => {
    const result = await updateProductService(req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const updateProductOrder = async (req, res) => {
    if (req.body.price < 0 || req.body.quantity < 0) {
        return badRequestResponse(res, 'Dữ liệu không hợp lệ');
    }
    const result = await updateProductInOrderService(req.user, req.params.id, req.body);
    return handleServiceResponse(res, result);
};

const deleteProduct = async (req, res) => {
    const result = await deleteProductService(req.params.id);
    return handleServiceResponse(res, result);
};

module.exports = {
    createProduct,
    getProductsByCustomerId,
    updateProduct,
    updateProductOrder,
    deleteProduct,
};
