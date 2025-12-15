// responseCodes.js
module.exports = {
    // Error codes
    EC: {
        SUCCESS: 0,
        ERROR: -1,
        UNAUTHORIZED: -401,
        FORBIDDEN: -403,
        NOT_FOUND: -404,
    },
    // Error messages
    EM: {
        SUCCESS: 'Thành công',
        ERROR: 'Đã xảy ra lỗi, vui lòng thử lại sau',
        UNAUTHORIZED: 'Vui lòng đăng nhập để tiếp tục',
        FORBIDDEN: 'Bạn không có quyền thực hiện hành động này',
        NOT_FOUND: 'Không tìm thấy dữ liệu',
    },
    SERVER_ERROR: {
        status: 500,
        EC: -1,
        EM: 'Đã xảy ra lỗi, vui lòng thử lại sau',
    },
    UNPROFITABLE: {
        status: 403,
        EC: -1,
        EM: 'Bạn không có quyền thực hiện thao tác này',
    },
    REGISTER_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo tài khoản thành công',
    },
    EMAIL_EXISTS: {
        status: 400,
        EC: -1,
        EM: 'Email đã tồn tại, hãy thử email khác',
    },
    PHONE_EXISTS: {
        status: 400,
        EC: -1,
        EM: 'Số điện thoại đã tồn tại, hãy thử số điện thoại khác',
    },
    LOGIN_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Đăng nhập thành công',
    },
    INVALID_CREDENTIALS: {
        status: 400,
        EC: -1,
        EM: 'Email hoặc Password không hợp lệ',
    },
    ACCOUNT_NOT_FOUND: {
        status: 404,
        EC: -1,
        EM: 'Tài khoản không tồn tại',
    },
    UPDATE_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Cập nhật thông tin thành công',
    },
    DELETE_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xóa tài khoản thành công',
    },
    CHANGE_PASSWORD_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Đổi mật khẩu thành công',
    },
    NO_MATCH_PASSWORD: {
        status: 400,
        EC: -1,
        EM: 'Mật khẩu cũ không khớp',
    },
    USERNAME_EXISTS: {
        status: 400,
        EC: -1,
        EM: 'Tên đăng nhập đã tồn tại, hãy thử tên đăng nhập khác',
    },
    INVALID_EMPLOYEE: {
        status: 400,
        EC: -1,
        EM: 'Username hoặc password không hợp lệ',
    },
    NOT_ENOUGH: {
        status: 400,
        EC: -1,
        EM: 'Thông tin không đủ, hãy kiểm tra lại',
    },
    CREATE_PRODUCT_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Thêm sản phẩm thành công',
    },
    PRODUCT_NOT_FOUND: {
        status: 404,
        EC: -1,
        EM: 'Sản phẩm không tồn tại',
    },
    DELETE_PRODUCT_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xóa sản phẩm thành công',
    },
    PRODUCT_HAS_ORDER: {
        status: 400,
        EC: -1,
        EM: 'Sản phẩm đã được đặt hàng, không thể xóa',
    },
    INVALID: {
        status: 400,
        EC: -1,
        EM: 'Thông tin không hợp lệ, hãy kiểm tra lại',
    },
    BOL_EXISTS: {
        status: 400,
        EC: -1,
        EM: 'Mã vận đơn đã tồn tại',
    },
    ORDER_NOT_FOUND: {
        status: 404,
        EC: -1,
        EM: 'Đơn hàng không tồn tại',
    },
    NOT_FOUND: {
        status: 404,
        EC: -1,
        EM: 'Không tìm thấy dữ liệu',
    },
    BOL_NOT_FOUND: {
        status: 404,
        EC: -1,
        EM: 'Mã vận đơn không tồn tại',
    },
    DELETE_PARAMETER_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xóa thông số thành công',
    },
    DELETE_ORDER_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xóa đơn hàng thành công',
    },
    DELETE_BOL_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xóa mã vận đơn thành công',
    },
    CREATE_COMPLAINT_SUCCES: {
        status: 200,
        EC: 0,
        EM: 'Tạo khiếu nại thành công',
    },
    SHOP_LIMIT: {
        status: 400,
        EC: -1,
        EM: 'Giỏ hàng quá nhiều, hãy bỏ bớt sản phẩm trước khi thêm mới',
    },
    COMPLAINT_ALREADY_PROCESSED: {
        status: 400,
        EC: -1,
        EM: 'Khiếu nại đã được xử lý',
    },
    CONFIRM_PROCESS_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Xác nhận xử lý thành công',
    },
    INVALID_TRANSACTION: {
        status: 400,
        EC: -1,
        EM: 'Giao dịch không hợp lệ',
    },
    BALANCE_NOT_ENOUGH: {
        status: 400,
        EC: -1,
        EM: 'Số dư không đủ',
    },
    CREATE_TRANSACTION_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo giao dịch thành công',
    },
    CREATE_ORDER_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo đơn hàng thành công',
    },
    ORDER_NOT_DEPOSIT: {
        status: 400,
        EC: -1,
        EM: 'Đơn hàng chưa đặt cọc',
    },
    CREATE_HISTORY_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo lịch sử thành công',
    },
    ORDER_NOT_ORDERING: {
        status: 400,
        EC: -1,
        EM: 'Đơn hàng chưa được đặt hàng',
    },
    CREATE_BOL_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo mã vận đơn thành công',
    },
    CREATE_DELIVERY_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo phiếu giao hàng thành công',
    },
    DELIVERY_EXPORTED: {
        status: 400,
        EC: -1,
        EM: 'Phiếu giao hàng đã được xuất kho',
    },
    CREATE_WAREHOUSE_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo kho thành công',
    },
    ORDER_DIFFERENT_SHOP: {
        status: 400,
        EC: -1,
        EM: 'Các sản phẩm không cùng shop',
    },
    PRODUCT_ALREADY_ORDERED: {
        status: 400,
        EC: -1,
        EM: 'Sản phẩm đã được đặt hàng',
    },
    CONTRACT_CODE_EXISTED: {
        status: 400,
        EC: -1,
        EM: 'Mã hợp đồng đã tồn tại',
    },
    GET_DATA_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Lấy dữ liệu thành công',
    },
    DATA_NOT_FOUND: {
        status: 200,
        EC: 0,
        EM: 'Không có kết quả nào được tìm thấy',
    },
    BOL_IMPORTED: {
        status: 400,
        EC: -1,
        EM: 'Đơn hàng đã được nhập kho',
    },
    STATUS_ORDER_INCORRECT: {
        status: 400,
        EC: -1,
        EM: 'Trạng thái đơn hàng không chính xác',
    },
    CREATE_SUCCESS: {
        status: 200,
        EC: 0,
        EM: 'Tạo thành công',
    },
};
