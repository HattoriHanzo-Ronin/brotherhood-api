import { describe, expect, it } from "vitest";
import DefaultUserRolesMapper from "../../src/mappers/impl/default-user-roles-mapper.js";

describe("DefaultUserRolesMapper", () => {
    it("stores administrative scope only on the ADMIN assignment", () => {
        const assignments = DefaultUserRolesMapper.rolesToPersistence({
            userId: "user-1", roles: ["CVZ", "ADMIN"], scope: ["ADMIN", "CVZ"]
        });
        expect(assignments).toEqual([
            { user_id: "user-1", role: "CVZ", scope: null },
            { user_id: "user-1", role: "ADMIN", scope: "ADMIN,CVZ" }
        ]);
    });

    it("groups role rows by user and restores the administrative scope", () => {
        const acl = DefaultUserRolesMapper.rolesByUsersToDomain([
            { user_id: "user-1", role: "ADMIN", scope: "CVZ" },
            { user_id: "user-2", role: "CVZ", scope: null },
            { user_id: "user-1", role: "CVZ", scope: null }
        ]);
        expect(acl).toEqual(new Map([
            ["user-1", { roles: ["ADMIN", "CVZ"], scope: ["CVZ"] }],
            ["user-2", { roles: ["CVZ"] }]
        ]));
    });
});
