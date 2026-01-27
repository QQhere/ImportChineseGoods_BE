const authorizationService = require('../services/authorizationService');
const { EC, EM } = require('../utils/responseTypes');

const checkPermission = (requiredPermissions, options = {}) => {
    const { requireAll = false, allowCustomer = false } = options;

    const permissions = Array.isArray(requiredPermissions)
        ? requiredPermissions
        : [requiredPermissions];

    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    EC: EC.UNAUTHORIZED,
                    EM: EM.UNAUTHORIZED,
                });
            }

            const { role, userType, permissions: userPermissions } = req.user;

            // Cho phép customer nếu option allowCustomer = true
            if (userType === 'customer') {
                if (allowCustomer) {
                    return next();
                }
                return res.status(403).json({
                    EC: EC.FORBIDDEN,
                    EM: 'Khách hàng không có quyền truy cập chức năng này',
                });
            }

            if (role === 'admin') {
                return next();
            }

            let hasAccess;
            if (requireAll) {
                hasAccess = permissions.every(
                    (p) => userPermissions && userPermissions[p] === true
                );
            } else {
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
        next();
    }
};

const hasPermission = (req, permission) => {
    if (!req.user) {
        return false;
    }
    if (req.user.role === 'admin') {
        return true;
    }
    return req.user.permissions && req.user.permissions[permission] === true;
};

const hasAnyPermission = (req, permissions) => {
    if (!req.user) {
        return false;
    }
    if (req.user.role === 'admin') {
        return true;
    }
    return permissions.some((p) => req.user.permissions && req.user.permissions[p] === true);
};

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
