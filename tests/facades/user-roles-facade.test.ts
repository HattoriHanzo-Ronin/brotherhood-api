import { describe, expect, it, vi } from "vitest";
import DefaultUserRolesFacade from "../../src/facades/impl/default-user-roles-facade.js";
import DefaultUserRolesMapper from "../../src/mappers/impl/default-user-roles-mapper.js";
import type UserRolesModel from "../../src/models/user-roles-model.js";
import DefaultUserRolesService from "../../src/services/impl/default-user-roles-service.js";

const CLIENT_TX = { id: "users-transaction" };

describe("DefaultUserRolesFacade", () => {
    it("replaces role rows with the transaction supplied by the users facade", async () => {
        const userRolesModel: UserRolesModel<typeof CLIENT_TX> = {
            getByUsers: vi.fn(async () => []),
            insertMany: vi.fn(async ({ userRoles }) => userRoles),
            deleteByUser: vi.fn(async () => null)
        };
        const facade = new DefaultUserRolesFacade({
            userRolesService: new DefaultUserRolesService({ userRolesModel }), userRolesMapper: DefaultUserRolesMapper
        });

        await expect(facade.replace({
            clientTx: CLIENT_TX, userId: "user-1", roles: ["ADMIN"], scope: ["CVZ"]
        })).resolves.toEqual({ roles: ["ADMIN"], scope: ["CVZ"] });
        expect(userRolesModel.deleteByUser).toHaveBeenCalledWith({ clientTx: CLIENT_TX, userId: "user-1" });
        expect(userRolesModel.insertMany).toHaveBeenCalledWith({
            clientTx: CLIENT_TX,
            userRoles: [{ user_id: "user-1", role: "ADMIN", scope: "CVZ" }]
        });
        expect(userRolesModel.deleteByUser).toHaveBeenCalledBefore(vi.mocked(userRolesModel.insertMany));
    });
});
