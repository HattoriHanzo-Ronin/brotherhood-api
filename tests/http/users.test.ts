import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ADMIN_ID, CVZ_ID, PASSWORD, SCOPED_ID, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

let app: Awaited<ReturnType<typeof createAuthTestApp>>;

beforeEach(async () => {
    app = await createAuthTestApp();
});

afterEach(async () => {
    await app.close();
});

async function login(username: string, password = PASSWORD): Promise<string> {
    const response = await app.request("/auth", { method: "POST", ...json({ username, password }) });
    expect(response.status).toBe(200);
    return cookies(response)[0];
}

describe("Users HTTP", () => {
    it.each([
        { method: "GET", path: "/users" },
        { method: "GET", path: `/users/${CVZ_ID}` },
        { method: "POST", path: "/users" },
        { method: "PATCH", path: "/users" },
        { method: "PUT", path: "/users" },
        { method: "PATCH", path: "/users/password" },
        { method: "PUT", path: "/users/password" },
        { method: "DELETE", path: `/users/${CVZ_ID}` }
    ])("requires authentication for $method $path", async ({ method, path }) => {
        const response = await app.request(path, { method });
        expect(response.status).toBe(401);
        expect(await response.json()).toMatchObject({ code: "AUTHENTICATION_REQUIRED" });
    });

    it("returns 404 for an unknown route before authentication and validates matched identifiers", async () => {
        expect((await app.request("/users/unknown/nested")).status).toBe(404);
        const admin = await login("admin");
        const invalid = await app.request("/users/invalid-uuid", { headers: { Cookie: admin } });
        expect(invalid.status).toBe(400);
        expect(await invalid.json()).toMatchObject({ code: "VALIDATION_FAILED", details: [{ field: "id" }] });
    });

    it("keeps the users and their roles on the same snapshot as the list version", async () => {
        const admin = await login("admin");
        app.afterUsersVersionRead(async () => {
            const response = await app.request("/users", {
                method: "POST", ...json({ username: "concurrent", password: PASSWORD, active: true, roles: ["CVZ"] }, admin)
            });
            expect(response.status).toBe(201);
        });

        const list = await app.request("/users", { headers: { Cookie: admin } });
        expect(list.status).toBe(200);
        expect(list.headers.get("Data-Version")).toBe("1");
        expect(await list.json()).not.toContainEqual(expect.objectContaining({ username: "concurrent" }));

        app.afterUsersVersionRead();
        const refreshed = await app.request("/users", { headers: { Cookie: admin } });
        expect(refreshed.headers.get("Data-Version")).toBe("2");
        expect(await refreshed.json()).toContainEqual(expect.objectContaining({ username: "concurrent", roles: ["CVZ"] }));
    });

    it("creates and deletes users, normalizes roles and validates scopes", async () => {
        const admin = await login("admin");
        const user = { username: "New_User", password: PASSWORD, active: true };
        const initial = await app.request("/users", { headers: { Cookie: admin } });
        expect(initial.headers.get("Data-Version")).toBe("1");

        const create = await app.request("/users", { method: "POST", ...json({ ...user, roles: ["cvz"] }, admin) });
        expect(create.status).toBe(201);
        const created = await create.json();
        expect(created).toMatchObject({ username: user.username, active: true, roles: ["CVZ"] });
        expect(created).not.toHaveProperty("password");
        expect(created).not.toHaveProperty("passwordHash");
        expect(await login(user.username)).toMatch(/^access_token=/);
        expect((await app.request("/users", { headers: { Cookie: admin } })).headers.get("Data-Version")).toBe("2");

        for (const acl of [{ roles: ["OTHER"] }, { roles: ["CVZ"], scope: ["CVZ"] }, { roles: ["ADMIN"] }, { scope: ["CVZ"] }]) {
            const invalid = await app.request("/users", { method: "POST", ...json({ ...user, ...acl }, admin) });
            expect(invalid.status).toBe(400);
            expect(await invalid.json()).toMatchObject({ code: "VALIDATION_FAILED" });
        }

        const removed = await app.request(`/users/${created.id}`, { method: "DELETE", headers: { Cookie: admin } });
        expect(await removed.json()).toEqual({ id: created.id });
        expect((await app.request(`/users/${created.id}`, { headers: { Cookie: admin } })).status).toBe(404);
    });

    it("enforces scoped admin and CVZ permissions", async () => {
        const scoped = await login("scoped");
        const cvz = await login("cvz");

        const visible = await app.request("/users", { headers: { Cookie: scoped } });
        expect(visible.status).toBe(200);
        const [user] = await visible.json();
        expect(user).toMatchObject({ id: CVZ_ID, roles: ["CVZ"] });
        expect(user).not.toHaveProperty("scope");
        expect((await app.request(`/users/${ADMIN_ID}`, { headers: { Cookie: scoped } })).status).toBe(404);
        expect((await app.request("/users", { headers: { Cookie: cvz } })).status).toBe(403);

        const scopedOwn = await app.request("/users", { method: "PATCH", ...json({ id: SCOPED_ID, username: "updated" }, scoped) });
        expect(scopedOwn.status).toBe(403);
        const empty = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID }, cvz) });
        expect(await empty.json()).toMatchObject({ code: "USER_EMPTY_UPDATE" });

        const elevate = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID, roles: ["ADMIN"], scope: ["ADMIN"] }, scoped) });
        expect(elevate.status).toBe(403);
        const other = await app.request("/users", { method: "PATCH", ...json({ id: SCOPED_ID, username: "updated" }, cvz) });
        expect(other.status).toBe(403);
        const own = await app.request("/users", { method: "PUT", ...json({ id: CVZ_ID, username: "Updated_User" }, cvz) });
        expect(own.status).toBe(200);
        expect(await own.json()).toEqual({ username: "Updated_User" });
        expect(await login("Updated_User")).toMatch(/^access_token=/);
    });

    it("applies scope-only updates to administrators and rejects them for CVZ users", async () => {
        const admin = await login("admin");
        const invalid = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID, scope: ["CVZ"] }, admin) });
        expect(invalid.status).toBe(400);
        expect(await invalid.json()).toMatchObject({ code: "VALIDATION_FAILED", details: [{ field: "scope" }] });

        const updated = await app.request("/users", { method: "PATCH", ...json({ id: SCOPED_ID, scope: ["ADMIN"] }, admin) });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toMatchObject({ id: SCOPED_ID, roles: ["ADMIN"], scope: ["ADMIN"] });
    });

    it("persists a super administrator's own expanded scope and restores it on refresh", async () => {
        const session = await app.request("/auth", { method: "POST", ...json({ username: "admin", password: PASSWORD }) });
        expect(session.status).toBe(200);
        const [access, refresh] = cookies(session);
        const scope = ["ADMIN", "CVZ", "FORUM"];
        const updated = await app.request("/users", {
            method: "PATCH", ...json({ id: ADMIN_ID, roles: ["ADMIN"], scope }, access)
        });
        expect(updated.status).toBe(200);
        expect(await updated.json()).toMatchObject({ id: ADMIN_ID, roles: ["ADMIN"], scope });

        const renewed = await app.request("/auth/refresh", { method: "POST", headers: { Cookie: refresh } });
        expect(renewed.status).toBe(200);
        expect(await renewed.json()).toMatchObject({ user: { id: ADMIN_ID, roles: ["ADMIN"], scope } });
    });

    it("inherits a scoped admin's roles and rolls back creation without roles", async () => {
        const admin = await login("admin");
        const scoped = await login("scoped");
        const basic = { password: PASSWORD, active: true };
        const inherited = await app.request("/users", { method: "POST", ...json({ ...basic, username: "inherited" }, scoped) });
        expect(inherited.status).toBe(201);
        const { id } = await inherited.json();
        const access = await app.request(`/users/${id}`, { headers: { Cookie: admin } });
        expect(await access.json()).toMatchObject({ roles: ["CVZ"] });

        const unassigned = await app.request("/users", { method: "POST", ...json({ ...basic, username: "without_role" }, admin) });
        expect(unassigned.status).toBe(500);
        expect(await unassigned.json()).toMatchObject({ code: "ACL_ROLE_REQUIRED" });
        const afterFailure = await app.request("/users", { headers: { Cookie: admin } });
        expect(afterFailure.headers.get("Data-Version")).toBe("2");
        expect(await afterFailure.json()).not.toEqual(expect.arrayContaining([expect.objectContaining({ username: "without_role" })]));
    });

    it("restores an expanded FORUM scope and applies it to new users", async () => {
        const admin = await login("admin");
        const updated = await app.request("/users", {
            method: "PATCH", ...json({ id: SCOPED_ID, scope: ["CVZ", "FORUM"] }, admin)
        });
        expect(updated.status).toBe(200);

        const session = await app.request("/auth", { method: "POST", ...json({ username: "scoped", password: PASSWORD }) });
        expect(session.status).toBe(200);
        expect(await session.json()).toMatchObject({ user: { roles: ["ADMIN"], scope: ["CVZ", "FORUM"] } });
        const [access] = cookies(session);
        const created = await app.request("/users", {
            method: "POST", ...json({ username: "forum_inherited", password: PASSWORD, active: true }, access)
        });
        expect(created.status).toBe(201);
        const { id } = await created.json();
        const inherited = await app.request(`/users/${id}`, { headers: { Cookie: admin } });
        expect(await inherited.json()).toMatchObject({ roles: ["CVZ", "FORUM"] });
    });

    it("lets a limited administrator choose roles within scope and rejects assignments outside it", async () => {
        const admin = await login("admin");
        const cvzOnly = await login("scoped");
        const cvzCreation = await app.request("/users", {
            method: "POST",
            ...json({ username: "cvz_only", password: PASSWORD, active: true, roles: ["CVZ"] }, cvzOnly)
        });
        expect(cvzCreation.status).toBe(201);
        const cvzUser = await cvzCreation.json();
        expect(cvzUser).toMatchObject({ roles: ["CVZ"] });
        const cvzUpdate = await app.request("/users", {
            method: "PATCH", ...json({ id: cvzUser.id, username: "cvz_renamed", roles: ["CVZ"] }, cvzOnly)
        });
        expect(cvzUpdate.status).toBe(200);
        expect(await cvzUpdate.json()).toMatchObject({ username: "cvz_renamed", roles: ["CVZ"] });

        const outsideScope = await app.request("/users", {
            method: "PATCH", ...json({ id: CVZ_ID, roles: ["FORUM"] }, cvzOnly)
        });
        expect(outsideScope.status).toBe(403);
        const granted = await app.request("/users", {
            method: "PATCH", ...json({ id: SCOPED_ID, scope: ["CVZ", "FORUM"] }, admin)
        });
        expect(granted.status).toBe(200);
        const scoped = await login("scoped");
        const cvz = await login("cvz");
        const user = { username: "forum_only", password: PASSWORD, active: true };
        const created = await app.request("/users", { method: "POST", ...json({ ...user, roles: ["FORUM"] }, scoped) });
        expect(created.status).toBe(201);
        const createdUser = await created.json();
        const { id } = createdUser;
        expect(createdUser).toMatchObject({ roles: ["FORUM"] });
        expect(createdUser).not.toHaveProperty("scope");
        const visible = await app.request(`/users/${id}`, { headers: { Cookie: scoped } });
        expect(visible.status).toBe(200);
        expect(await visible.json()).toMatchObject({ id, roles: ["FORUM"] });
        expect((await app.request(`/users/${id}`, { headers: { Cookie: cvzOnly } })).status).toBe(404);

        for (const [cookie, body] of [
            [scoped, { id: ADMIN_ID, roles: ["FORUM"] }],
            [scoped, { id: SCOPED_ID, roles: ["FORUM"] }],
            [scoped, { id, roles: ["ADMIN"], scope: ["FORUM"] }],
            [scoped, { id, scope: ["FORUM"] }],
            [cvz, { id: CVZ_ID, roles: ["FORUM"] }]
        ] as const) {
            const denied = await app.request("/users", { method: "PATCH", ...json(body, cookie) });
            expect(denied.status).toBe(403);
        }

        const deniedCreation = await app.request("/users", {
            method: "POST", ...json({ ...user, username: "outside_scope", roles: ["ADMIN"], scope: ["FORUM"] }, scoped)
        });
        expect(deniedCreation.status).toBe(403);
        expect(await (await app.request(`/users/${id}`, { headers: { Cookie: admin } })).json()).toMatchObject({ roles: ["FORUM"] });

        const changed = await app.request("/users", { method: "PUT", ...json({ id, roles: ["CVZ"] }, scoped) });
        expect(changed.status).toBe(200);
        expect(await changed.json()).toMatchObject({ id, roles: ["CVZ"] });
        expect(await (await app.request(`/users/${id}`, { headers: { Cookie: admin } })).json()).toMatchObject({ roles: ["CVZ"] });
        const profile = await app.request("/users", { method: "PATCH", ...json({ id, username: "forum_renamed" }, scoped) });
        expect(profile.status).toBe(200);
        expect(await profile.json()).toMatchObject({ id, roles: ["CVZ"] });
        expect(await (await app.request(`/users/${id}`, { headers: { Cookie: admin } })).json()).toMatchObject({
            username: "forum_renamed", roles: ["CVZ"]
        });
    });

    it("applies updated roles to access tokens issued on refresh", async () => {
        const admin = await login("admin");
        const promoted = await app.request("/users", {
            method: "PATCH", ...json({ id: CVZ_ID, roles: ["ADMIN"], scope: ["CVZ"] }, admin)
        });
        expect(await promoted.json()).toMatchObject({ id: CVZ_ID, roles: ["ADMIN"], scope: ["CVZ"] });

        const response = await app.request("/auth", { method: "POST", ...json({ username: "cvz", password: PASSWORD }) });
        expect(await response.json()).toMatchObject({ user: { id: CVZ_ID, roles: ["ADMIN"], scope: ["CVZ"] } });
        const [access, refresh] = cookies(response);
        expect((await app.request("/users", { headers: { Cookie: access } })).status).toBe(200);

        const demoted = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID, roles: ["CVZ"] }, admin) });
        const user = await demoted.json();
        expect(user).toMatchObject({ id: CVZ_ID, roles: ["CVZ"] });
        expect(user).not.toHaveProperty("scope");
        expect((await app.request("/users", { headers: { Cookie: access } })).status).toBe(200);
        const renewed = await app.request("/auth/refresh", { method: "POST", headers: { Cookie: refresh } });
        expect(await renewed.json()).toEqual({
            user: {
                id: CVZ_ID, username: "cvz", roles: ["CVZ"], active: true,
                created_at: expect.any(String), updated_at: expect.any(String)
            }
        });
        const [renewedAccess] = cookies(renewed);
        expect((await app.request("/users", { headers: { Cookie: renewedAccess } })).status).toBe(403);
    });

    it.each(["PATCH", "PUT"])("validates the current password and accepts the new one via %s", async (method) => {
        const session = await app.request("/auth", { method: "POST", ...json({ username: "cvz", password: PASSWORD }) });
        const [cvz] = cookies(session);
        const newPassword = "Change1!";
        const wrong = await app.request("/users/password", {
            method, ...json({ currentPassword: "WrongPassword123!", newPassword }, cvz)
        });
        expect(wrong.status).toBe(401);
        expect(await wrong.json()).toMatchObject({ code: "USER_INCORRECT_PASSWORD" });

        const tooShort = await app.request("/users/password", {
            method, ...json({ currentPassword: PASSWORD, newPassword: "Chang1!" }, cvz)
        });
        expect(tooShort.status).toBe(400);
        expect(await tooShort.json()).toMatchObject({
            code: "VALIDATION_FAILED",
            details: [{ field: "newPassword", message: "Longitud mínima 8 caracteres" }]
        });

        const changed = await app.request("/users/password", {
            method, ...json({ currentPassword: PASSWORD, newPassword }, cvz)
        });
        expect(changed.status).toBe(200);
        const previousLogin = await app.request("/auth", { method: "POST", ...json({ username: "cvz", password: PASSWORD }) });
        expect(previousLogin.status).toBe(401);
        expect(await login("cvz", newPassword)).toMatch(/^access_token=/);
    });

    it("links accounts by UUID and returns the relationship from both users", async () => {
        const admin = await login("admin");
        const response = await app.request("/users", {
            method: "POST",
            ...json({ username: "Secondary", password: PASSWORD, active: true, roles: ["CVZ"], main_account_id: CVZ_ID }, admin)
        });
        expect(response.status).toBe(201);
        const secondary = await response.json();
        expect(secondary).toMatchObject({ main_account_id: CVZ_ID });
        expect(secondary).not.toHaveProperty("secondary_account_id");
        const main = await app.request(`/users/${CVZ_ID}`, { headers: { Cookie: admin } });
        const principal = await main.json();
        expect(principal).toMatchObject({ secondary_account_id: secondary.id });
        expect(principal).not.toHaveProperty("main_account_id");
        const list = await app.request("/users", { headers: { Cookie: admin } });
        expect(await list.json()).toEqual(expect.arrayContaining([
            expect.objectContaining({ id: CVZ_ID, secondary_account_id: secondary.id }),
            expect.objectContaining({ id: secondary.id, main_account_id: CVZ_ID })
        ]));

        const self = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID, main_account_id: CVZ_ID }, admin) });
        expect(self.status).toBe(400);
        const cvz = await login("cvz");
        const denied = await app.request("/users", { method: "PATCH", ...json({ id: CVZ_ID, main_account_id: null }, cvz) });
        expect(denied.status).toBe(403);
        const missing = await app.request("/users", {
            method: "PATCH", ...json({ id: secondary.id, main_account_id: "13abf296-15ab-47e1-a885-33400caa38e3" }, admin)
        });
        expect(missing.status).toBe(404);

        const unlinked = await app.request("/users", { method: "PUT", ...json({ id: secondary.id, main_account_id: null }, admin) });
        expect(unlinked.status).toBe(200);
        expect(await unlinked.json()).not.toHaveProperty("main_account_id");
        const mainAfter = await app.request(`/users/${CVZ_ID}`, { headers: { Cookie: admin } });
        const unrelated = await mainAfter.json();
        expect(unrelated).not.toHaveProperty("secondary_account_id");
        expect(unrelated).not.toHaveProperty("main_account_id");

        const relinked = await app.request("/users", {
            method: "PATCH", ...json({ id: secondary.id, main_account_id: CVZ_ID }, admin)
        });
        expect(relinked.status).toBe(200);
        expect(await relinked.json()).toMatchObject({ main_account_id: CVZ_ID });
        const renamed = await app.request("/users", {
            method: "PUT", ...json({ id: secondary.id, username: "Renamed_Secondary" }, admin)
        });
        expect(renamed.status).toBe(200);
        expect(await renamed.json()).toMatchObject({ username: "Renamed_Secondary", main_account_id: CVZ_ID });
    });
});
