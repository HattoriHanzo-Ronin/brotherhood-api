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
        expect(user).toMatchObject({ id: CVZ_ID });
        expect(user).not.toHaveProperty("roles");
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
});
