const express = require('express');
const {
    createOrderReturn,
    updateReturnStatus,
    inspectReturn,
    processRefund,
    cancelOrderReturn,
    queryOrderReturns,
    getOrderReturnById,
    getOrderReturnByCode,
    getOrderReturnStats,
    getRefundableAmount,
    // Customer APIs
    getCustomerOrderReturns,
    customerUpdateReturnInfo,
    customerConfirmShipped,
} = require('../../controllers/orderReturnController');
const checkRole = require('../../middleware/checkRole');
const { checkPermission } = require('../../middleware/checkPermission');
const { PERMISSIONS } = require('../../constants/permissions');

const router = express.Router();

// ═══════════════════════════════════════════════════════════════
// CUSTOMER APIs
// ═══════════════════════════════════════════════════════════════

// Customer: Lấy danh sách đơn hoàn/trả hàng của mình
router.get('/customer', checkRole('include', ['customer']), getCustomerOrderReturns);

// Customer: Cập nhật thông tin vận chuyển trả hàng
router.put('/:id/shipping-info', checkRole('include', ['customer']), customerUpdateReturnInfo);

// Customer: Xác nhận đã gửi hàng
router.put('/:id/confirm-shipped', checkRole('include', ['customer']), customerConfirmShipped);

// ═══════════════════════════════════════════════════════════════
// QUERY & STATS
// ═══════════════════════════════════════════════════════════════

// Lấy thống kê đơn hoàn/trả hàng - cần quyền returns.view
router.get('/stats', checkPermission(PERMISSIONS.RETURNS.VIEW), getOrderReturnStats);

// Lấy số tiền có thể hoàn cho order/consignment - cần quyền returns.view
// Query: entity_type=order|consignment, entity_id=xxx
router.get('/refundable-amount', checkPermission(PERMISSIONS.RETURNS.VIEW), getRefundableAmount);

// Lấy danh sách đơn hoàn/trả hàng - cần quyền returns.view
router.get('/', checkPermission(PERMISSIONS.RETURNS.VIEW), queryOrderReturns);

// Lấy đơn hoàn/trả hàng theo return_code (public - không cần auth đặc biệt)
router.get('/code/:returnCode', getOrderReturnByCode);

// Lấy chi tiết đơn hoàn/trả hàng theo ID - cần quyền returns.view
router.get('/:id', checkPermission(PERMISSIONS.RETURNS.VIEW), getOrderReturnById);

// ═══════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════

// Tạo đơn hoàn/trả hàng - cần quyền returns.create
// Body: { order_id / consignment_id, type, refund_amount, reason, ... }
router.post('/', checkPermission(PERMISSIONS.RETURNS.CREATE), createOrderReturn);

// ═══════════════════════════════════════════════════════════════
// UPDATE RETURN STATUS (chỉ dùng cho type = return_refund)
// ═══════════════════════════════════════════════════════════════

// Cập nhật trạng thái trả hàng - cần quyền returns.edit
// Body: { return_status, shipping_carrier?, pickup_address?, ... }
// return_status: pending -> shipping -> received -> inspecting -> inspection_done
router.put('/:id/return-status', checkPermission(PERMISSIONS.RETURNS.EDIT), updateReturnStatus);

// ═══════════════════════════════════════════════════════════════
// INSPECT (chỉ dùng cho type = return_refund)
// ═══════════════════════════════════════════════════════════════

// Kiểm tra hàng trả và quyết định chấp nhận/từ chối - cần quyền returns.approve
// Body: { inspection_status, inspection_note?, adjusted_refund_amount? }
// inspection_status: accepted / partial_accepted / rejected
router.put('/:id/inspect', checkPermission(PERMISSIONS.RETURNS.APPROVE), inspectReturn);

// ═══════════════════════════════════════════════════════════════
// REFUND
// ═══════════════════════════════════════════════════════════════

// Xử lý hoàn tiền (cộng vào balance của customer) - cần quyền returns.approve và transactions.create
// Body: { amount?, staff_note? }
router.put(
    '/:id/refund',
    checkPermission([PERMISSIONS.RETURNS.APPROVE, PERMISSIONS.TRANSACTIONS.CREATE], {
        requireAll: true,
    }),
    processRefund
);

// ═══════════════════════════════════════════════════════════════
// CANCEL
// ═══════════════════════════════════════════════════════════════

// Hủy đơn hoàn/trả hàng - cần quyền returns.delete
// Body: { staff_note? }
router.put('/:id/cancel', checkPermission(PERMISSIONS.RETURNS.DELETE), cancelOrderReturn);

module.exports = router;
