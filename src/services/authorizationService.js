const sequelize = require('../config');
const { DEFAULT_ROLE_PERMISSIONS, permissionsToMap } = require('../constants/permissions');

/**
 * Authorization Service
 * Xử lý logic phân quyền trong hệ thống
 */
class AuthorizationService {
    /**
     * Lấy danh sách permissions của một role từ database
     * Nếu không có trong DB, trả về permissions mặc định từ constants
     */
    async getRolePermissions(role) {
        try {
            const RolePermission = sequelize.models.RolePermission;
            if (!RolePermission) {
                // Model chưa được load, dùng default
                return DEFAULT_ROLE_PERMISSIONS[role] || [];
            }

            const rolePermission = await RolePermission.findOne({
                where: { role },
            });

            if (rolePermission) {
                return rolePermission.permissions || [];
            }

            // Fallback to default permissions
            return DEFAULT_ROLE_PERMISSIONS[role] || [];
        } catch (error) {
            console.error('Error getting role permissions:', error);
            return DEFAULT_ROLE_PERMISSIONS[role] || [];
        }
    }

    /**
     * Lấy custom permissions của một employee (override)
     */
    async getEmployeeCustomPermissions(employeeId) {
        try {
            const EmployeePermission = sequelize.models.EmployeePermission;
            if (!EmployeePermission) {
                return { granted: [], revoked: [] };
            }

            const customPermissions = await EmployeePermission.findOne({
                where: { employee_id: employeeId },
            });

            return {
                granted: customPermissions?.granted_permissions || [],
                revoked: customPermissions?.revoked_permissions || [],
            };
        } catch (error) {
            console.error('Error getting employee custom permissions:', error);
            return { granted: [], revoked: [] };
        }
    }

    /**
     * Tính toán permissions cuối cùng của employee
     * = Role permissions + Granted - Revoked
     */
    async getEffectivePermissions(employeeId, role) {
        // 1. Lấy permissions từ role
        const rolePermissions = await this.getRolePermissions(role);

        // 2. Lấy custom permissions của employee
        const { granted, revoked } = await this.getEmployeeCustomPermissions(employeeId);

        // 3. Tính toán: (role permissions + granted) - revoked
        const effectivePermissions = new Set(rolePermissions);

        // Thêm granted permissions
        granted.forEach((p) => effectivePermissions.add(p));

        // Loại bỏ revoked permissions
        revoked.forEach((p) => effectivePermissions.delete(p));

        return Array.from(effectivePermissions);
    }

    /**
     * Tính toán permissions cuối cùng của employee và trả về dạng map
     * = Role permissions + Granted - Revoked
     * @returns {Object} Map dạng { "orders.view": true, "orders.create": true, ... }
     */
    async getEffectivePermissionsMap(employeeId, role) {
        const permissionsArray = await this.getEffectivePermissions(employeeId, role);
        return permissionsToMap(permissionsArray);
    }

    /**
     * Kiểm tra employee có permission cụ thể không
     */
    async hasPermission(employeeId, role, permissionCode) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissions.includes(permissionCode);
    }

    /**
     * Kiểm tra employee có bất kỳ permission nào trong danh sách không
     */
    async hasAnyPermission(employeeId, role, permissionCodes) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissionCodes.some((code) => permissions.includes(code));
    }

    /**
     * Kiểm tra employee có tất cả permissions trong danh sách không
     */
    async hasAllPermissions(employeeId, role, permissionCodes) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissionCodes.every((code) => permissions.includes(code));
    }

    /**
     * Cập nhật permissions cho một role
     */
    async updateRolePermissions(role, permissions, description = null) {
        try {
            const RolePermission = sequelize.models.RolePermission;
            const [rolePermission, created] = await RolePermission.findOrCreate({
                where: { role },
                defaults: {
                    permissions,
                    description,
                },
            });

            if (!created) {
                rolePermission.permissions = permissions;
                if (description !== null) {
                    rolePermission.description = description;
                }
                await rolePermission.save();
            }

            return rolePermission;
        } catch (error) {
            console.error('Error updating role permissions:', error);
            throw error;
        }
    }

    /**
     * Cập nhật custom permissions cho employee
     */
    async updateEmployeePermissions(employeeId, grantedPermissions = [], revokedPermissions = []) {
        try {
            const EmployeePermission = sequelize.models.EmployeePermission;
            const [employeePermission, created] = await EmployeePermission.findOrCreate({
                where: { employee_id: employeeId },
                defaults: {
                    granted_permissions: grantedPermissions,
                    revoked_permissions: revokedPermissions,
                },
            });

            if (!created) {
                employeePermission.granted_permissions = grantedPermissions;
                employeePermission.revoked_permissions = revokedPermissions;
                await employeePermission.save();
            }

            return employeePermission;
        } catch (error) {
            console.error('Error updating employee permissions:', error);
            throw error;
        }
    }

    /**
     * Xóa custom permissions của employee (reset về mặc định theo role)
     */
    async resetEmployeePermissions(employeeId) {
        try {
            const EmployeePermission = sequelize.models.EmployeePermission;
            await EmployeePermission.destroy({
                where: { employee_id: employeeId },
            });
            return true;
        } catch (error) {
            console.error('Error resetting employee permissions:', error);
            throw error;
        }
    }

    /**
     * Seed default permissions cho tất cả roles vào database
     */
    async seedDefaultPermissions() {
        try {
            const roleDescriptions = {
                admin: 'Quản trị viên - Có toàn quyền trong hệ thống',
                accountant: 'Kế toán - Quản lý giao dịch và thống kê',
                sales: 'Nhân viên kinh doanh - Quản lý khách hàng và đơn hàng',
                order: 'Nhân viên đặt hàng - Xử lý đơn hàng và đơn ký gửi',
                warehouse: 'Nhân viên kho - Quản lý kho và phiếu giao hàng',
            };

            for (const [role, permissions] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
                await this.updateRolePermissions(role, permissions, roleDescriptions[role]);
            }

            console.log('Default permissions seeded successfully');
            return true;
        } catch (error) {
            console.error('Error seeding default permissions:', error);
            throw error;
        }
    }
}

module.exports = new AuthorizationService();
