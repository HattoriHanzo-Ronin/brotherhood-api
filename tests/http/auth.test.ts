import { afterEach, beforeEach, describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { APP_ORIGIN, ADMIN_ID, PASSWORD, TEST_REFRESH_SECRET, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

let app: Awaited<ReturnType<typeof createAuthTestApp>>;

beforeEach(async () => {
    app = await createAuthTestApp();
});

afterEach(async () => {
    await app.close();
});

describe("Auth HTTP", () => {
    it("issues HTTP-only cookies, rotates once and revokes the refresh token at logout", async () => {
        const response = await app.request("/auth", { method: "POST", ...json({ username: "admin", password: PASSWORD }) });
        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(await response.json()).toEqual({ user: { id: ADMIN_ID, username: "admin", roles: ["ADMIN"], scope: ["ADMIN"] } });

        const setCookies = response.headers.getSetCookie();
        expect(setCookies).toHaveLength(2);
        expect(setCookies[0]).toMatch(/^access_token=.+; Max-Age=900; Path=\/;/);
        expect(setCookies[1]).toMatch(/^refresh_token=.+; Max-Age=604800; Path=\/auth;/);
        for (const header of setCookies) {
            expect(header).toContain("HttpOnly");
            expect(header).toContain("Secure");
            expect(header).toContain("SameSite=Strict");
        }

        const [access, refresh] = cookies(response);
        expect(app.getSessionCount()).toBe(1);
        expect((await app.request("/users", { headers: { Cookie: access } })).status).toBe(200);

        const refreshRequest = { method: "POST", headers: { Cookie: refresh, Origin: APP_ORIGIN } };
        const results = await Promise.all([app.request("/auth/refresh", refreshRequest), app.request("/auth/refresh", refreshRequest)]);
        expect(results.map(({ status }) => status).sort()).toEqual([200, 401]);
        const [success] = results.filter(({ ok }) => ok);
        expect(await success.json()).toMatchObject({ user: { id: ADMIN_ID } });
        const [nextAccess, nextRefresh] = cookies(success);
        expect(nextRefresh).not.toBe(refresh);
        expect((await app.request("/users", { headers: { Cookie: access } })).status).toBe(200);

        const unauthorizedLogout = await app.request("/auth", { method: "DELETE", headers: { Cookie: nextRefresh } });
        expect(unauthorizedLogout.status).toBe(401);
        expect(await unauthorizedLogout.json()).toMatchObject({ code: "AUTHENTICATION_REQUIRED" });
        expect(app.getSessionCount()).toBe(1);

        const logout = await app.request("/auth", { method: "DELETE", headers: { Cookie: `${nextAccess}; ${nextRefresh}` } });
        expect(logout.status).toBe(204);
        expect(logout.headers.getSetCookie()).toEqual([
            expect.stringMatching(/^access_token=; Path=\/;/),
            expect.stringMatching(/^refresh_token=; Path=\/auth;/)
        ]);
        expect(app.getSessionCount()).toBe(0);
        expect((await app.request("/users", { headers: { Cookie: nextAccess } })).status).toBe(200);
        expect((await app.request("/auth/refresh", { method: "POST", headers: { Cookie: nextRefresh } })).status).toBe(401);
    });

    it("rejects foreign origins, body tokens and expired refresh cookies", async () => {
        const login = json({ username: "admin", password: PASSWORD });
        const rejected = await app.request("/auth", {
            method: "POST",
            ...login,
            headers: { "Content-Type": "application/json", Origin: "https://foreign.example" }
        });
        expect(rejected.status).toBe(403);
        expect(rejected.headers.getSetCookie()).toEqual([]);

        const missing = await app.request("/auth/refresh", { method: "POST", ...json({ refreshToken: "in-body" }) });
        expect(missing.status).toBe(400);
        expect(await missing.json()).toMatchObject({
            code: "VALIDATION_FAILED",
            details: [{ field: "refreshToken", message: "Requerido" }]
        });

        const expired = jwt.sign({ id: ADMIN_ID }, TEST_REFRESH_SECRET, { expiresIn: -1 });
        const expiredRefresh = await app.request("/auth/refresh", {
            method: "POST", headers: { Cookie: `refresh_token=${expired}` }
        });
        expect(expiredRefresh.status).toBe(401);
        expect(expiredRefresh.headers.getSetCookie()).toEqual([]);
    });

    it.each(["cross-site", "same-site", "none"])("rejects Sec-Fetch-Site=%s even with the configured Origin", async (fetchSite) => {
        const response = await app.request("/auth", {
            method: "POST",
            ...json({ username: "admin", password: PASSWORD }),
            headers: { "Content-Type": "application/json", Origin: APP_ORIGIN, "Sec-Fetch-Site": fetchSite }
        });
        expect(response.status).toBe(403);
        expect(await response.json()).toMatchObject({ code: "ORIGIN_NOT_ALLOWED" });
        expect(response.headers.getSetCookie()).toEqual([]);
        expect(app.getSessionCount()).toBe(0);
    });

    it("accepts a browser request with matching Origin and same-origin fetch metadata", async () => {
        const response = await app.request("/auth", {
            method: "POST",
            ...json({ username: "admin", password: PASSWORD }),
            headers: { "Content-Type": "application/json", Origin: APP_ORIGIN, "Sec-Fetch-Site": "same-origin" }
        });
        expect(response.status).toBe(200);
        expect(response.headers.getSetCookie()).toHaveLength(2);
    });

    it("rejects invalid credentials and rejects a refresh token at an access endpoint", async () => {
        const failed = await app.request("/auth", {
            method: "POST", ...json({ username: "admin", password: "IncorrectPassword123!" })
        });
        expect(failed.status).toBe(401);
        expect(await failed.json()).toMatchObject({ code: "USER_INVALID_CREDENTIALS" });
        expect(failed.headers.getSetCookie()).toEqual([]);

        const response = await app.request("/auth", { method: "POST", ...json({ username: "admin", password: PASSWORD }) });
        const [, refresh] = cookies(response);
        const invalid = await app.request("/users", { headers: { Cookie: refresh.replace("refresh_token=", "access_token=") } });
        expect(invalid.status).toBe(401);
        expect(await invalid.json()).toMatchObject({ code: "INVALID_TOKEN" });
        expect((await app.request("/auth/unknown", { method: "POST" })).status).toBe(404);
    });
});
