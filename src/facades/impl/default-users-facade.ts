import type { AuthUserParams } from "../../types/auth/auth-facade.js";
import type { AllowedManageParams, FilterAclParams, ForbiddenParams, UsersFacadeDependencies } from "../../types/users/default-users-facade.js";
import type UsersFacade from "../users-facade.js";
import type { ChangePasswordParams, CreateUserParams, GetUserParams, GetUserWithoutAuthParams, UpdatedUserResponse, UpdateUserParams, UserResponse } from "../../types/users/users-facade.js";
import type { UserCredentials } from "../../types/users/users-model.js";
import type { MappedUser } from "../../types/users/users-mapper.js";
import ApiError from "../../utils/error/api-error.js";
import { SOCKET_ENTITY, USER_ROLE } from "../../config/constants.js";
import API_ERROR from "../../config/errors.js";

const { admin } = USER_ROLE;
const { userNotFound, aclPermissionDenied, validationFailed } = API_ERROR;

/**
 * Users facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUsersFacade<Transaction> implements UsersFacade {
    constructor(private readonly dependencies: UsersFacadeDependencies<Transaction>) {}

    async getAll({ authUser }: AuthUserParams) {
        const { readSnapshot, dataVersionsFacade, usersService, userRolesFacade } = this.dependencies;
        const { version, result, aclByUser } = await readSnapshot(async (clientTx) => {
            const { version } = await dataVersionsFacade.getById({ id: SOCKET_ENTITY.users, clientTx });
            const result = await usersService.getAll({ clientTx });
            const aclByUser = await userRolesFacade.getByUsers({ usersId: result.map(({ id }) => id), clientTx });
            return { version, result, aclByUser };
        });
        const users = this.dependencies.usersMapper.usersToDomain({ users: result, aclByUser });
        const data = users
            .filter(({ roles }) => this.allowedManage({ authUser, userRoles: roles }))
            .map((user) => this.filterAcl({ authUser, source: user }));
        return { version, data };
    }

    async getById(params: GetUserWithoutAuthParams): Promise<MappedUser>;

    async getById(params: GetUserParams): Promise<UserResponse>;
    async getById({ authUser, id }: GetUserParams) {
        const result = await this.dependencies.usersService.getById({ id });
        const aclByUser = await this.dependencies.userRolesFacade.getByUsers({ usersId: [result.id] });
        const user = this.dependencies.usersMapper.userToDomain({ source: result, acl: aclByUser.get(result.id) });
        ApiError.handle([
            {
                condition: Boolean(authUser && !this.allowedManage({ authUser, userRoles: user.roles })),
                message: "El usuario no existe",
                status: 404,
                apiError: userNotFound
            }
        ]);
        if (!authUser) {
            return user;
        }

        return this.filterAcl({ authUser, source: user });
    }

    async authenticate({ username, password }: UserCredentials) {
        const { id } = await this.dependencies.usersService.authenticate({ username, password });
        const aclByUser = await this.dependencies.userRolesFacade.getByUsers({ usersId: [id] });
        return this.dependencies.usersMapper.userToDomain({ source: { id, username }, acl: aclByUser.get(id) });
    }

    async create({ authUser, user }: CreateUserParams) {
        const { roles, scope: userScope, ...newUser } = user;
        let userRoles = roles;
        const { scope: authScope } = authUser;
        const superAdmin = authScope?.includes(admin);
        if (!superAdmin) {
            this.forbiddenError({ condition: !authScope?.length || userScope || (roles && !this.allowedManage({ authUser, userRoles: roles })) });
            userRoles = roles ?? authScope;
        }

        if (newUser.main_account_id) {
            await this.getById({ authUser, id: newUser.main_account_id });
        }

        return this.dependencies.tx(async (clientTx) => {
            const result = await this.dependencies.usersService.create({ clientTx, user: newUser });
            const acl = await this.dependencies.userRolesFacade.createMany({
                clientTx,
                userId: result.id,
                roles: userRoles,
                scope: userScope
            });
            const createdUser = this.dependencies.usersMapper.userToDomain({ source: result, acl });
            const versions = await this.dependencies.dataVersionsFacade.getChanged({ clientTx });
            await this.dependencies.socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return this.filterAcl({ authUser, source: createdUser });
        });
    }

    async update({ authUser, data, changePassword = false }: UpdateUserParams) {
        const { id: updatedUserId, roles: updatedUserRoles, scope: updatedUserScope, ...newData } = data;
        const { id: authUserId, roles: authUserRoles, scope: authUserScope } = authUser;
        const { active, password } = newData;
        const isAdmin = authUserRoles.includes(admin);
        const superAdmin = authUserScope?.includes(admin);
        const isSelf = authUserId === updatedUserId.toLowerCase();
        const updatesActive = active != null;
        const { usersService, usersMapper, userRolesFacade, tx } = this.dependencies;

        if (!isAdmin) {
            this.forbiddenError({
                condition: updatedUserRoles || updatedUserScope || updatesActive || newData.main_account_id !== undefined ||
                    !isSelf || (password && !changePassword)
            });
        }

        if (isAdmin) {
            this.forbiddenError({
                condition: (isSelf && (updatesActive || (password && !changePassword))) ||
                    (!superAdmin && (updatedUserScope ||
                        (updatedUserRoles && (isSelf || !this.allowedManage({ authUser, userRoles: updatedUserRoles })))))
            });
        }

        if (newData.main_account_id) {
            await this.getById({ authUser, id: newData.main_account_id });
        }

        return tx(async (clientTx) => {
            const writesAcl = Boolean(updatedUserRoles || updatedUserScope);
            const user = await usersService.getById({ id: updatedUserId, clientTx, lock: writesAcl });
            const aclByUser = isAdmin ? await userRolesFacade.getByUsers({ usersId: [user.id], clientTx }) : undefined;
            const { roles: userRoles, scope: userScope } = usersMapper.userToDomain({ source: user, acl: aclByUser?.get(user.id) });

            if (isAdmin && !superAdmin) {
                this.forbiddenError({ condition: !this.allowedManage({ authUser, userRoles }) });
            }

            if (isAdmin && superAdmin) {
                const wouldLoseAdminScope = userScope?.includes(admin) && updatedUserScope && !updatedUserScope.includes(admin);
                const wouldLoseAdminRole = isSelf && userRoles.includes(admin) && updatedUserRoles && !updatedUserRoles.includes(admin);
                this.forbiddenError({ condition: wouldLoseAdminScope || wouldLoseAdminRole });

                if (updatedUserScope && !(updatedUserRoles ?? userRoles).includes(admin)) {
                    throw new ApiError({
                        message: "Error al validar los datos",
                        status: 400,
                        apiError: validationFailed,
                        details: [{ field: "scope", message: "No se puede definir scope para un usuario que no sea administrador" }]
                    });
                }
            }

            const onlyUpdateAcl = Object.keys(newData).length === 0 && (superAdmin || updatedUserRoles !== undefined);
            const result = onlyUpdateAcl ? user : await usersService.update({ clientTx, id: user.id, data: newData });
            if (!result) {
                throw new ApiError({ message: "El usuario no existe", status: 404, apiError: userNotFound });
            }

            const basicResult = usersMapper.userInfoToDomain({ source: result });
            let response: UpdatedUserResponse = basicResult;
            if (!isAdmin) {
                const { username } = result;
                response = { username };
            }

            if (isAdmin) {
                response = this.filterAcl({ authUser, source: { ...basicResult, roles: userRoles, scope: userScope } });
            }

            const isUpdatedRoles = updatedUserRoles && (
                updatedUserRoles.length !== userRoles.length || !userRoles.every((role) => updatedUserRoles.includes(role))
            );
            const currentUserScope = userScope ?? [];
            const isUpdatedScope = updatedUserScope && (
                updatedUserScope.length !== currentUserScope.length || !currentUserScope.every((role) => updatedUserScope.includes(role))
            );
            if (isUpdatedRoles || isUpdatedScope) {
                const acl = await userRolesFacade.replace({
                    clientTx,
                    userId: user.id,
                    roles: updatedUserRoles ?? userRoles,
                    scope: updatedUserScope ?? userScope
                });
                response = this.filterAcl({ authUser, source: usersMapper.userToDomain({ source: result, acl }) });
            }

            const versions = await this.dependencies.dataVersionsFacade.getChanged({ clientTx });
            await this.dependencies.socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            return response;
        });
    }

    async changePassword({ authUser, currentPassword, newPassword }: ChangePasswordParams) {
        const { id } = authUser;
        await this.dependencies.usersService.checkPassword({ id, password: currentPassword });
        await this.update({ authUser, data: { id, password: newPassword }, changePassword: true });
    }

    async delete({ authUser, id }: GetUserParams) {
        await this.getById({ authUser, id });
        return this.dependencies.tx(async (clientTx) => {
            const result = await this.dependencies.usersService.delete({ id, clientTx });
            if (result !== null) {
                const versions = await this.dependencies.dataVersionsFacade.getChanged({ clientTx });
                await this.dependencies.socketNotificationsPublisher.publish({ clientTx, event: { versions } });
            }

            return result ?? { id };
        });
    }

    private allowedManage({ authUser, userRoles }: AllowedManageParams): boolean {
        const { scope } = authUser;
        return Boolean(scope && (scope.includes(admin) || userRoles.every((role) => scope.includes(role))));
    }

    private filterAcl({ authUser, source }: FilterAclParams): UserResponse {
        const { scope } = authUser ?? {};
        if (!authUser || scope?.includes(admin)) {
            return source;
        }

        const roles = source.roles?.filter((role) => scope?.includes(role)) ?? [];
        const result = { ...source, roles };
        delete result.scope;
        return result;
    }

    private forbiddenError({ condition }: ForbiddenParams): void {
        ApiError.handle([
            {
                condition: Boolean(condition),
                message: "No tiene permisos para realizar esa acción",
                status: 403,
                apiError: aclPermissionDenied
            }
        ]);
    }
}
