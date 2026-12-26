import { describe, expect, it, vi } from "vitest";
import DefaultUsersFacade from "../../src/facades/impl/default-users-facade.js";
import DefaultUserRolesMapper from "../../src/mappers/impl/default-user-roles-mapper.js";
import DefaultUsersMapper from "../../src/mappers/impl/default-users-mapper.js";
import type { VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";
import type { UsersFacadeDependencies } from "../../src/types/users/default-users-facade.js";
import type { UserAcl } from "../../src/types/user-roles/user-roles-mapper.js";
import type { UserDomainInfo } from "../../src/types/users/users-mapper.js";
import type { UserBasicInfo } from "../../src/types/users/users-model.js";

const USER: UserDomainInfo = {
    id: "user-1", username: "Clan_User", active: true,
    created_at: new Date("2026-01-01T00:00:00Z"), updated_at: new Date("2026-01-01T00:00:00Z")
};
const STORED_USER: UserBasicInfo = { ...USER, main_account_id: null, secondary_account_id: null };
const ADMIN: VerifiedAccessToken = { id: "admin-1", roles: ["ADMIN"], scope: ["ADMIN"], iat: 1, exp: 2 };
const LIMITED_ADMIN: VerifiedAccessToken = { ...ADMIN, scope: ["CVZ"] };
const CLIENT_TX = { id: "users-transaction" };

function createFacade(): { facade: DefaultUsersFacade<typeof CLIENT_TX>; dependencies: UsersFacadeDependencies<typeof CLIENT_TX> } {
    const dependencies: UsersFacadeDependencies<typeof CLIENT_TX> = {
        usersService: {
            getAll: vi.fn(async () => [STORED_USER, { ...STORED_USER, id: "admin-2" }]),
            getById: vi.fn(async () => STORED_USER),
            authenticate: vi.fn(async () => STORED_USER),
            checkPassword: vi.fn(async () => {}),
            create: vi.fn(async () => STORED_USER),
            update: vi.fn(async () => STORED_USER),
            delete: vi.fn(async ({ id }) => ({ id }))
        },
        usersMapper: DefaultUsersMapper,
        userRolesFacade: {
            getByUsers: vi.fn(async () => new Map<string, UserAcl>([
                [USER.id, { roles: ["CVZ"] }],
                ["admin-2", { roles: ["ADMIN"], scope: ["ADMIN"] }]
            ])),
            createMany: vi.fn(async ({ userId, roles, scope }) => {
                return DefaultUserRolesMapper.rolesByUsersToDomain(
                    DefaultUserRolesMapper.rolesToPersistence({ userId, roles, scope }) ?? []
                ).get(userId);
            }),
            replace: vi.fn<UsersFacadeDependencies<typeof CLIENT_TX>["userRolesFacade"]["replace"]>(async () => ({ roles: ["ADMIN"], scope: ["CVZ"] }))
        },
        dataVersionsFacade: {
            getById: vi.fn(async () => ({ version: "9223372036854775807" })),
            getChanged: vi.fn(async () => ({}))
        },
        socketNotificationsPublisher: { publish: vi.fn(async () => {}) },
        readSnapshot: vi.fn(async (callback) => callback(CLIENT_TX)),
        tx: vi.fn(async (callback) => callback(CLIENT_TX))
    };
    return { facade: new DefaultUsersFacade(dependencies), dependencies };
}

describe("DefaultUsersFacade", () => {
    it("reads users, roles and version through the same snapshot and filters limited administrators", async () => {
        const { facade, dependencies } = createFacade();
        await expect(facade.getAll({ authUser: LIMITED_ADMIN })).resolves.toEqual({
            version: "9223372036854775807", data: [{ ...USER, roles: ["CVZ"] }]
        });
        expect(dependencies.readSnapshot).toHaveBeenCalledOnce();
        expect(dependencies.dataVersionsFacade.getById).toHaveBeenCalledWith({ id: "users", clientTx: CLIENT_TX });
        expect(dependencies.usersService.getAll).toHaveBeenCalledWith({ clientTx: CLIENT_TX });
        expect(dependencies.userRolesFacade.getByUsers).toHaveBeenCalledWith({ usersId: [USER.id, "admin-2"], clientTx: CLIENT_TX });
    });

    it("returns ACL data to administrators with ADMIN scope", async () => {
        const { facade } = createFacade();
        const { data } = await facade.getAll({ authUser: ADMIN });
        expect(data).toEqual([
            { ...USER, roles: ["CVZ"] },
            { ...USER, id: "admin-2", roles: ["ADMIN"], scope: ["ADMIN"] }
        ]);
    });

    it("inherits the limited administrator's scope on creation and returns assigned roles", async () => {
        const { facade, dependencies } = createFacade();
        const user = { username: USER.username, password: "Abcd1234", active: true };
        await expect(facade.create({ authUser: LIMITED_ADMIN, user })).resolves.toEqual({ ...USER, roles: ["CVZ"] });
        expect(dependencies.usersService.create).toHaveBeenCalledWith({ clientTx: CLIENT_TX, user });
        expect(dependencies.userRolesFacade.createMany).toHaveBeenCalledWith({
            clientTx: CLIENT_TX, userId: USER.id, roles: ["CVZ"], scope: undefined
        });
    });

    it("rejects explicit role assignment by a limited administrator before starting a write", async () => {
        const { facade, dependencies } = createFacade();
        await expect(facade.create({
            authUser: LIMITED_ADMIN,
            user: { username: USER.username, password: "Abcd1234", active: true, roles: ["ADMIN"] }
        })).rejects.toMatchObject({ status: 403, code: "ACL_PERMISSION_DENIED" });
        expect(dependencies.tx).not.toHaveBeenCalled();
        expect(dependencies.usersService.create).not.toHaveBeenCalled();
    });

    it("creates explicit roles in the user transaction and propagates role failures", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Role write failed");
        vi.mocked(dependencies.userRolesFacade.createMany).mockRejectedValueOnce(failure);
        await expect(facade.create({
            authUser: ADMIN,
            user: { username: USER.username, password: "Abcd1234", active: true, roles: ["CVZ"] }
        })).rejects.toBe(failure);
        expect(dependencies.userRolesFacade.createMany).toHaveBeenCalledWith({
            clientTx: CLIENT_TX, userId: USER.id, roles: ["CVZ"], scope: undefined
        });
        expect(dependencies.socketNotificationsPublisher.publish).not.toHaveBeenCalled();
    });

    it("rejects changing another account for a non-administrator", async () => {
        const { facade, dependencies } = createFacade();
        await expect(facade.update({
            authUser: { id: "other-user", roles: ["CVZ"], iat: 1, exp: 2 }, data: { id: USER.id, username: "Changed" }
        })).rejects.toMatchObject({ status: 403, code: "ACL_PERMISSION_DENIED" });
        expect(dependencies.tx).not.toHaveBeenCalled();
    });

    it("prevents a password update when checking the current password fails", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Incorrect password");
        vi.mocked(dependencies.usersService.checkPassword).mockRejectedValueOnce(failure);
        await expect(facade.changePassword({ authUser: ADMIN, currentPassword: "OldPass1", newPassword: "NewPass1" })).rejects.toBe(failure);
        expect(dependencies.usersService.update).not.toHaveBeenCalled();
        expect(dependencies.tx).not.toHaveBeenCalled();
    });
    it.each(["create", "update", "delete"] as const)("queues the changed version inside the %s transaction", async (operation) => {
        const { facade, dependencies } = createFacade();
        const versions = { users: "9223372036854775807" };
        vi.mocked(dependencies.dataVersionsFacade.getChanged).mockResolvedValueOnce(versions);
        switch (operation) {
            case "create":
                await facade.create({ authUser: ADMIN, user: { username: USER.username, password: "Abcd1234", active: true, roles: ["CVZ"] } });
                break;
            case "update":
                await facade.update({ authUser: ADMIN, data: { id: USER.id, username: "Renamed" } });
                break;
            case "delete":
                await facade.delete({ authUser: ADMIN, id: USER.id });
                break;
        }

        expect(dependencies.dataVersionsFacade.getChanged).toHaveBeenCalledWith({ clientTx: CLIENT_TX });
        expect(dependencies.socketNotificationsPublisher.publish).toHaveBeenCalledWith({ clientTx: CLIENT_TX, event: { versions } });
        expect(dependencies.dataVersionsFacade.getChanged).toHaveBeenCalledBefore(vi.mocked(dependencies.socketNotificationsPublisher.publish));
    });

    it("propagates publication failures out of the write transaction", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Notification publication failed");
        vi.mocked(dependencies.socketNotificationsPublisher.publish).mockRejectedValueOnce(failure);
        await expect(facade.create({
            authUser: ADMIN, user: { username: USER.username, password: "Abcd1234", active: true, roles: ["CVZ"] }
        })).rejects.toBe(failure);
    });

    it("does not queue a delete notification when persistence returns no deleted row", async () => {
        const { facade, dependencies } = createFacade();
        vi.mocked(dependencies.usersService.delete).mockResolvedValueOnce(null);
        await expect(facade.delete({ authUser: ADMIN, id: USER.id })).resolves.toEqual({ id: USER.id });
        expect(dependencies.dataVersionsFacade.getChanged).not.toHaveBeenCalled();
        expect(dependencies.socketNotificationsPublisher.publish).not.toHaveBeenCalled();
    });

});
