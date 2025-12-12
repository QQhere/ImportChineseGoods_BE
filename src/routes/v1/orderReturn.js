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

// Lấy thống kê đơn hoàn/trả hàng
router.get('/stats', checkRole('exclude', ['warehouse']), getOrderReturnStats);

// Lấy số tiền có thể hoàn cho order/consignment
// Query: entity_type=order|consignment, entity_id=xxx
router.get('/refundable-amount', checkRole('exclude', ['warehouse', 'customer']), getRefundableAmount);

// Lấy danh sách đơn hoàn/trả hàng (tất cả role trừ warehouse)
router.get('/', checkRole('exclude', ['warehouse']), queryOrderReturns);

// Lấy đơn hoàn/trả hàng theo return_code (public - không cần auth đặc biệt)
router.get('/code/:returnCode', getOrderReturnByCode);

// Lấy chi tiết đơn hoàn/trả hàng theo ID (tất cả role trừ warehouse)
router.get('/:id', checkRole('exclude', ['warehouse']), getOrderReturnById);

// ═══════════════════════════════════════════════════════════════
// CREATE
// ═══════════════════════════════════════════════════════════════

// Tạo đơn hoàn/trả hàng (admin, order_manager, accountant)
// Body: { order_id / consignment_id, type, refund_amount, reason, ... }
router.post(
    '/',
    checkRole('include', ['admin', 'order_manager', 'accountant']),
    createOrderReturn
);

// ═══════════════════════════════════════════════════════════════
// UPDATE RETURN STATUS (chỉ dùng cho type = return_refund)
// ═══════════════════════════════════════════════════════════════

// Cập nhật trạng thái trả hàng
// Body: { return_status, shipping_carrier?, pickup_address?, ... }
// return_status: pending -> shipping -> received -> inspecting -> inspection_done
router.put(
    '/:id/return-status',
    checkRole('include', ['admin', 'order_manager', 'warehouse']),
    updateReturnStatus
);

// ═══════════════════════════════════════════════════════════════
// INSPECT (chỉ dùng cho type = return_refund)
// ═══════════════════════════════════════════════════════════════

// Kiểm tra hàng trả và quyết định chấp nhận/từ chối
// Body: { inspection_status, inspection_note?, adjusted_refund_amount? }
// inspection_status: accepted / partial_accepted / rejected
router.put(
    '/:id/inspect',
    checkRole('include', ['admin', 'order_manager', 'warehouse']),
    inspectReturn
);

// ═══════════════════════════════════════════════════════════════
// REFUND
// ═══════════════════════════════════════════════════════════════

// Xử lý hoàn tiền (cộng vào balance của customer)
// Body: { amount?, staff_note? }
router.put(
    '/:id/refund',
    checkRole('include', ['admin', 'accountant']),
    processRefund
);

// ═══════════════════════════════════════════════════════════════
// CANCEL
// ═══════════════════════════════════════════════════════════════

// Hủy đơn hoàn/trả hàng
// Body: { staff_note? }
router.put(
    '/:id/cancel',
    checkRole('include', ['admin', 'order_manager', 'accountant']),
    cancelOrderReturn
);

module.exports = router;
