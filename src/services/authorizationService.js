const sequelize = require('../config');
const { DEFAULT_ROLE_PERMISSIONS, permissionsToMap } = require('../constants/permissions');

class AuthorizationService {
    async getRolePermissions(role) {
        try {
            const RolePermission = sequelize.models.RolePermission;
            if (!RolePermission) {
                return DEFAULT_ROLE_PERMISSIONS[role] || [];
            }

            const rolePermission = await RolePermission.findOne({
                where: { role },
            });

            if (rolePermission) {
                return rolePermission.permissions || [];
            }

            return DEFAULT_ROLE_PERMISSIONS[role] || [];
        } catch (error) {
            console.error('Error getting role permissions:', error);
            return DEFAULT_ROLE_PERMISSIONS[role] || [];
        }
    }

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

    async getEffectivePermissions(employeeId, role) {
        const rolePermissions = await this.getRolePermissions(role);
        const { granted, revoked } = await this.getEmployeeCustomPermissions(employeeId);
        const effectivePermissions = new Set(rolePermissions);

        granted.forEach((p) => effectivePermissions.add(p));
        revoked.forEach((p) => effectivePermissions.delete(p));

        return Array.from(effectivePermissions);
    }

    async getEffectivePermissionsMap(employeeId, role) {
        const permissionsArray = await this.getEffectivePermissions(employeeId, role);
        return permissionsToMap(permissionsArray);
    }

    async hasPermission(employeeId, role, permissionCode) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissions.includes(permissionCode);
    }

    async hasAnyPermission(employeeId, role, permissionCodes) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissionCodes.some((code) => permissions.includes(code));
    }

    async hasAllPermissions(employeeId, role, permissionCodes) {
        const permissions = await this.getEffectivePermissions(employeeId, role);
        return permissionCodes.every((code) => permissions.includes(code));
    }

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

    async seedDefaultPermissions() {
        try {
            const roleDescriptions = {
                admin: 'Quản trị viên - Có toàn quyền trong hệ thống',
                accountant: 'Kế toán - Quản lý giao dịch và thống kê',
                sales: 'Cộng tác viên - Giới thiệu khách hàng và nhận hoa hồng',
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
