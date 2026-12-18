import { describe, expect, it } from "vitest";
import UsersSchema from "../../src/schemas/users-schema.js";

const USER = { username: "Clan_User", password: "Abcd1234", active: true };
const USER_ID = "50897c75-5113-4088-99ed-c0b811b646d0";

describe("UsersSchema", () => {
    it("preserves username case and accepts an eight-character password", () => {
        expect(UsersSchema.getValidatedSchema().parse(USER)).toEqual(USER);
    });

    it("normalizes roles and scopes without changing the username", () => {
        expect(UsersSchema.getValidatedSchema().parse({ ...USER, roles: ["admin", "cvz"], scope: ["cvz"] }))
            .toEqual({ ...USER, roles: ["ADMIN", "CVZ"], scope: ["CVZ"] });
    });

    it.each([
        { password: "Abcd123" },
        { username: "ab" },
        { roles: ["UNKNOWN"] },
        { roles: [] },
        { roles: ["CVZ"], scope: ["CVZ"] },
        { roles: ["ADMIN"] }
    ])("rejects invalid creation data: %j", (data) => {
        expect(UsersSchema.getValidatedSchema().safeParse({ ...USER, ...data }).success).toBe(false);
    });

    it("accepts a partial update without requiring omitted creation fields", () => {
        expect(UsersSchema.getPartialSchema().parse({ id: USER_ID, username: "Second_User" }))
            .toEqual({ id: USER_ID, username: "Second_User" });
        expect(UsersSchema.getPartialSchema().safeParse({ username: "Second_User" }).success).toBe(false);
    });
});
