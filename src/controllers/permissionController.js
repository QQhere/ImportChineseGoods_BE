const sequelize = require('../config');
const authorizationService = require('../services/authorizationService');
const {
    MODULES,
    ACTIONS,
    DEFAULT_ROLE_PERMISSIONS,
    PERMISSION_METADATA,
    ACTION_LABELS,
    getAllPermissions: getAllPermissionValues,
} = require('../constants/permissions');
const { EMPLOYEE_ROLE_VALUES } = require('../constants/enums');

// Helper để lấy models
const getModels = () => ({
    RolePermission: sequelize.models.RolePermission,
    EmployeePermission: sequelize.models.EmployeePermission,
    Employee: sequelize.models.Employee,
});

/**
 * Lấy danh sách tất cả permissions có trong hệ thống
 */
const getAllPermissions = async (req, res) => {
    try {
        // Trả về metadata của permissions theo module
        const permissionsByModule = Object.entries(PERMISSION_METADATA).map(
            ([moduleCode, meta]) => ({
                module: moduleCode,
                name: meta.name,
                icon: meta.icon,
                permissions: meta.actions.map((action) => ({
                    code: `${moduleCode}.${action}`,
                    action,
                    actionLabel: ACTION_LABELS[action],
                })),
            })
        );

        return res.status(200).json({
            EC: 0,
            EM: 'Lấy danh sách quyền thành công',
            DT: {
                modules: permissionsByModule,
                actions: ACTION_LABELS,
                allPermissions: getAllPermissionValues(),
            },
        });
    } catch (error) {
        console.error('Get all permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi lấy danh sách quyền',
        });
    }
};

/**
 * Lấy danh sách roles và permissions của từng role
 */
const getRolePermissions = async (req, res) => {
    try {
        const { RolePermission } = getModels();

        // Lấy từ database
        const rolePermissions = await RolePermission.findAll();

        // Map với default nếu chưa có trong DB
        const result = EMPLOYEE_ROLE_VALUES.map((role) => {
            const dbRecord = rolePermissions.find((rp) => rp.role === role);
            return {
                role,
                permissions: dbRecord?.permissions || DEFAULT_ROLE_PERMISSIONS[role] || [],
                description: dbRecord?.description || null,
                isFromDB: !!dbRecord,
            };
        });

        return res.status(200).json({
            EC: 0,
            EM: 'Lấy danh sách quyền theo vai trò thành công',
            DT: result,
        });
    } catch (error) {
        console.error('Get role permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi lấy danh sách quyền theo vai trò',
        });
    }
};

/**
 * Cập nhật permissions cho một role
 */
const updateRolePermissions = async (req, res) => {
    try {
        const { role } = req.params;
        const { permissions, description } = req.body;

        // Validate role
        if (!EMPLOYEE_ROLE_VALUES.includes(role)) {
            return res.status(400).json({
                EC: -1,
                EM: 'Vai trò không hợp lệ',
            });
        }

        // Validate permissions array
        if (!Array.isArray(permissions)) {
            return res.status(400).json({
                EC: -1,
                EM: 'Danh sách quyền không hợp lệ',
            });
        }

        // Validate each permission code
        const validPermissions = getAllPermissionValues();
        const invalidPermissions = permissions.filter((p) => !validPermissions.includes(p));
        if (invalidPermissions.length > 0) {
            return res.status(400).json({
                EC: -1,
                EM: `Quyền không hợp lệ: ${invalidPermissions.join(', ')}`,
            });
        }

        const updated = await authorizationService.updateRolePermissions(
            role,
            permissions,
            description
        );

        return res.status(200).json({
            EC: 0,
            EM: 'Cập nhật quyền cho vai trò thành công',
            DT: updated,
        });
    } catch (error) {
        console.error('Update role permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi cập nhật quyền cho vai trò',
        });
    }
};

/**
 * Lấy permissions của một employee cụ thể
 */
const getEmployeePermissions = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { Employee, EmployeePermission } = getModels();

        const employee = await Employee.findByPk(employeeId, {
            attributes: ['id', 'name', 'role'],
            include: [
                {
                    model: EmployeePermission,
                    as: 'customPermissions',
                },
            ],
        });

        if (!employee) {
            return res.status(404).json({
                EC: -1,
                EM: 'Nhân viên không tồn tại',
            });
        }

        // Lấy permissions hiệu lực
        const effectivePermissions = await authorizationService.getEffectivePermissions(
            employee.id,
            employee.role
        );

        // Lấy role permissions
        const rolePermissions = await authorizationService.getRolePermissions(employee.role);

        return res.status(200).json({
            EC: 0,
            EM: 'Lấy quyền của nhân viên thành công',
            DT: {
                employee: {
                    id: employee.id,
                    name: employee.name,
                    role: employee.role,
                },
                rolePermissions,
                customPermissions: {
                    granted: employee.customPermissions?.granted_permissions || [],
                    revoked: employee.customPermissions?.revoked_permissions || [],
                },
                effectivePermissions,
            },
        });
    } catch (error) {
        console.error('Get employee permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi lấy quyền của nhân viên',
        });
    }
};

/**
 * Cập nhật custom permissions cho employee
 */
const updateEmployeePermissions = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { grantedPermissions = [], revokedPermissions = [] } = req.body;
        const { Employee } = getModels();

        const employee = await Employee.findByPk(employeeId);
        if (!employee) {
            return res.status(404).json({
                EC: -1,
                EM: 'Nhân viên không tồn tại',
            });
        }

        // Validate permissions
        const validPermissions = getAllPermissionValues();
        const allCustom = [...grantedPermissions, ...revokedPermissions];
        const invalidPermissions = allCustom.filter((p) => !validPermissions.includes(p));
        if (invalidPermissions.length > 0) {
            return res.status(400).json({
                EC: -1,
                EM: `Quyền không hợp lệ: ${invalidPermissions.join(', ')}`,
            });
        }

        const updated = await authorizationService.updateEmployeePermissions(
            employeeId,
            grantedPermissions,
            revokedPermissions
        );

        // Lấy permissions hiệu lực sau khi cập nhật
        const effectivePermissions = await authorizationService.getEffectivePermissions(
            employeeId,
            employee.role
        );

        return res.status(200).json({
            EC: 0,
            EM: 'Cập nhật quyền cho nhân viên thành công',
            DT: {
                customPermissions: updated,
                effectivePermissions,
            },
        });
    } catch (error) {
        console.error('Update employee permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi cập nhật quyền cho nhân viên',
        });
    }
};

/**
 * Reset permissions của employee về mặc định theo role
 */
const resetEmployeePermissions = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { Employee } = getModels();

        const employee = await Employee.findByPk(employeeId);
        if (!employee) {
            return res.status(404).json({
                EC: -1,
                EM: 'Nhân viên không tồn tại',
            });
        }

        await authorizationService.resetEmployeePermissions(employeeId);

        // Lấy permissions hiệu lực (giờ là role permissions)
        const effectivePermissions = await authorizationService.getRolePermissions(employee.role);

        return res.status(200).json({
            EC: 0,
            EM: 'Đặt lại quyền về mặc định thành công',
            DT: {
                effectivePermissions,
            },
        });
    } catch (error) {
        console.error('Reset employee permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi đặt lại quyền',
        });
    }
};

/**
 * Lấy permissions của user đang đăng nhập
 * Trả về permissions dạng map: { "orders.view": true, "orders.create": true, ... }
 */
const getMyPermissions = async (req, res) => {
    try {
        const { id: employeeId, role } = req.user;

        // Trả về permissions dạng map để FE dễ check
        const permissionsMap = await authorizationService.getEffectivePermissionsMap(
            employeeId,
            role
        );

        return res.status(200).json({
            EC: 0,
            EM: 'Lấy quyền của bạn thành công',
            DT: {
                role,
                permissions: permissionsMap,
            },
        });
    } catch (error) {
        console.error('Get my permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi lấy quyền',
        });
    }
};

/**
 * Seed default permissions vào database
 */
const seedPermissions = async (req, res) => {
    try {
        await authorizationService.seedDefaultPermissions();

        return res.status(200).json({
            EC: 0,
            EM: 'Khởi tạo quyền mặc định thành công',
        });
    } catch (error) {
        console.error('Seed permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi khởi tạo quyền mặc định',
        });
    }
};

/**
 * Initialize permissions nếu table trống (không cần auth)
 * Chỉ chạy khi role_permissions table chưa có dữ liệu
 */
const initPermissions = async (req, res) => {
    try {
        const { RolePermission } = getModels();

        // Kiểm tra table có dữ liệu chưa
        const count = await RolePermission.count();
        if (count > 0) {
            return res.status(200).json({
                EC: 0,
                EM: 'Quyền mặc định đã được khởi tạo trước đó',
                DT: { alreadyInitialized: true, count },
            });
        }

        // Seed permissions
        await authorizationService.seedDefaultPermissions();

        return res.status(200).json({
            EC: 0,
            EM: 'Khởi tạo quyền mặc định thành công',
            DT: { alreadyInitialized: false },
        });
    } catch (error) {
        console.error('Init permissions error:', error);
        return res.status(500).json({
            EC: -1,
            EM: 'Lỗi khi khởi tạo quyền mặc định',
        });
    }
};

module.exports = {
    getAllPermissions,
    getRolePermissions,
    updateRolePermissions,
    getEmployeePermissions,
    updateEmployeePermissions,
    resetEmployeePermissions,
    getMyPermissions,
    seedPermissions,
    initPermissions,
};
