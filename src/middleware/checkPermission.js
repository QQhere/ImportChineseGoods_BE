const authorizationService = require('../services/authorizationService');
const { EC, EM } = require('../utils/responseTypes');

/**
 * Middleware kiểm tra permission
 * Sử dụng permissions map đã được load trong auth middleware
 * @param {string|string[]} requiredPermissions - Permission code(s) cần kiểm tra
 * @param {Object} options - Tùy chọn
 * @param {boolean} options.requireAll - true: cần tất cả permissions, false: cần 1 trong các permissions (default: false)
 */
const checkPermission = (requiredPermissions, options = {}) => {
    const { requireAll = false } = options;

    // Chuyển đổi string thành array nếu cần
    const permissions = Array.isArray(requiredPermissions)
        ? requiredPermissions
        : [requiredPermissions];

    return async (req, res, next) => {
        try {
            // Kiểm tra user đã đăng nhập chưa
            if (!req.user) {
                return res.status(401).json({
                    EC: EC.UNAUTHORIZED,
                    EM: EM.UNAUTHORIZED,
                });
            }

            const { role, userType, permissions: userPermissions } = req.user;

            // Customer không có permission system - block truy cập các API cần permission
            if (userType === 'customer') {
                return res.status(403).json({
                    EC: EC.FORBIDDEN,
                    EM: 'Khách hàng không có quyền truy cập chức năng này',
                });
            }

            // Admin luôn có quyền (bypass check)
            if (role === 'admin') {
                return next();
            }

            // Kiểm tra permissions từ map đã load trong auth middleware
            // userPermissions là object dạng { "orders.view": true, "orders.create": true, ... }
            let hasAccess;
            if (requireAll) {
                // Cần tất cả permissions
                hasAccess = permissions.every(
                    (p) => userPermissions && userPermissions[p] === true
                );
            } else {
                // Cần ít nhất 1 permission
                hasAccess = permissions.some((p) => userPermissions && userPermissions[p] === true);
            }

            if (!hasAccess) {
                return res.status(403).json({
                    EC: EC.FORBIDDEN,
                    EM: EM.FORBIDDEN || 'Bạn không có quyền thực hiện hành động này',
                });
            }

            next();
        } catch (error) {
            console.error('Permission check error:', error);
            return res.status(500).json({
                EC: EC.ERROR,
                EM: 'Lỗi kiểm tra quyền truy cập',
            });
        }
    };
};

/**
 * Middleware kiểm tra user có role cụ thể không
 * @param {string|string[]} allowedRoles - Role(s) được phép
 */
const checkRole = (allowedRoles) => {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                EC: EC.UNAUTHORIZED,
                EM: EM.UNAUTHORIZED,
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                EC: EC.FORBIDDEN,
                EM: EM.FORBIDDEN || 'Bạn không có quyền truy cập',
            });
        }

        next();
    };
};

/**
 * Middleware load permissions vào req.user dạng map
 * Sử dụng sau middleware xác thực để attach permissions
 * Format: { "orders.view": true, "orders.create": true, ... }
 */
const loadPermissions = async (req, res, next) => {
    try {
        if (req.user && req.user.role) {
            const { id: employeeId, role } = req.user;
            req.user.permissions = await authorizationService.getEffectivePermissionsMap(
                employeeId,
                role
            );
        }
        next();
    } catch (error) {
        console.error('Load permissions error:', error);
        req.user.permissions = {};
        next(); // Continue even if error, permissions will be empty
    }
};

/**
 * Helper function để check permission từ request
 * @param {Object} req - Express request object
 * @param {string} permission - Permission code cần kiểm tra
 * @returns {boolean}
 */
const hasPermission = (req, permission) => {
    if (!req.user) {
        return false;
    }
    if (req.user.role === 'admin') {
        return true;
    }
    return req.user.permissions && req.user.permissions[permission] === true;
};

/**
 * Helper function để check bất kỳ permission nào từ request
 * @param {Object} req - Express request object
 * @param {string[]} permissions - Danh sách permission codes cần kiểm tra
 * @returns {boolean}
 */
const hasAnyPermission = (req, permissions) => {
    if (!req.user) {
        return false;
    }
    if (req.user.role === 'admin') {
        return true;
    }
    return permissions.some((p) => req.user.permissions && req.user.permissions[p] === true);
};

/**
 * Helper function để check tất cả permissions từ request
 * @param {Object} req - Express request object
 * @param {string[]} permissions - Danh sách permission codes cần kiểm tra
 * @returns {boolean}
 */
const hasAllPermissions = (req, permissions) => {
    if (!req.user) {
        return false;
    }
    if (req.user.role === 'admin') {
        return true;
    }
    return permissions.every((p) => req.user.permissions && req.user.permissions[p] === true);
};

module.exports = {
    checkPermission,
    checkRole,
    loadPermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
};
