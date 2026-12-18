import type UserRolesFacade from "../user-roles-facade.js";
import type { UserRolesFacadeDependencies } from "../../types/user-roles/default-user-roles-facade.js";
import type { UserRolesWriteParams } from "../../types/user-roles/user-roles-facade.js";
import type { UsersByIdParams } from "../../types/user-roles/user-roles-model.js";

/**
 * Default user roles facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUserRolesFacade<Transaction> implements UserRolesFacade<Transaction> {
    constructor(private readonly dependencies: UserRolesFacadeDependencies<Transaction>) {}

    async getByUsers(params: UsersByIdParams<Transaction>) {
        return this.dependencies.userRolesMapper.rolesByUsersToDomain(
            await this.dependencies.userRolesService.getByUsers(params)
        );
    }

    async createMany({ clientTx, ...userRoles }: UserRolesWriteParams<Transaction>) {
        const source = await this.dependencies.userRolesService.createMany({
            clientTx,
            userRoles: this.dependencies.userRolesMapper.rolesToPersistence(userRoles)
        });
        return this.dependencies.userRolesMapper.rolesByUsersToDomain(source).get(userRoles.userId);
    }

    async replace({ clientTx, ...userRoles }: UserRolesWriteParams<Transaction>) {
        const source = await this.dependencies.userRolesService.replace({
            clientTx,
            userId: userRoles.userId,
            userRoles: this.dependencies.userRolesMapper.rolesToPersistence(userRoles)
        });
        return this.dependencies.userRolesMapper.rolesByUsersToDomain(source).get(userRoles.userId);
    }
}
