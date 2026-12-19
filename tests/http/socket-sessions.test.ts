import { once } from "node:events";
import { WebSocket } from "ws";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SOCKET_DEFAULTS } from "../../src/config/constants.js";
import DefaultSocketSessionsService from "../../src/services/impl/default-socket-sessions-service.js";
import { CVZ_ID, APP_ORIGIN, PASSWORD, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

vi.mock("../../src/utils/logger/logger.js", () => ({
    default: { getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) }
}));

describe("Socket sessions HTTP", () => {
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response)[0];
    }

    async function createSession(cookie: string): Promise<string> {
        const response = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: cookie } });
        expect(response.status).toBe(201);
        const { id, expiresAt } = await response.json();
        expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now());
        return id;
    }

    beforeEach(async () => {
        app = await createAuthTestApp();
    });

    afterEach(async () => {
        await app.close();
        vi.useRealTimers();
    });

    it.each([
        { method: "POST", path: "/socket-sessions" },
        { method: "POST", path: `/socket-sessions/${CVZ_ID}/refresh` },
        { method: "DELETE", path: `/socket-sessions/${CVZ_ID}` }
    ])("requires authentication for $method $path", async ({ method, path }) => {
        const response = await app.request(path, { method });
        expect(response.status).toBe(401);
        expect(await response.json()).toMatchObject({ code: "AUTHENTICATION_REQUIRED" });
    });

    it.each([
        { data: "invalid-json", binary: false },
        { data: JSON.stringify({ entities: [] }), binary: false },
        { data: JSON.stringify({ entities: ["unknown"] }), binary: false },
        { data: JSON.stringify({ entities: ["users"] }), binary: true }
    ])("closes invalid subscriptions: %j", async ({ data, binary }) => {
        const cookie = await login("admin");
        const id = await createSession(cookie);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: cookie } });
        const closed = once(socket, "close");
        await once(socket, "open");
        const error = once(socket, "message");
        socket.send(data, { binary });
        expect(JSON.parse((await error)[0].toString())).toMatchObject({ code: "VALIDATION_FAILED" });
        expect((await closed)[0]).toBe(1008);
    });

    it("delivers version events, refreshes the owned subscription and closes it over HTTP", async () => {
        await app.close();
        const service = new DefaultSocketSessionsService({ ...SOCKET_DEFAULTS, reservedConnections: new Map() });
        app = await createAuthTestApp(service);
        const cookie = await login("admin");
        const id = await createSession(cookie);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: cookie } });
        const closed = once(socket, "close");
        await once(socket, "open");
        const acknowledged = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["users"] }));
        await acknowledged;
        const notification = once(socket, "message");
        service.notify({ entity: "users", version: "9223372036854775807" });
        expect(JSON.parse((await notification)[0].toString())).toEqual({ entity: "users", version: "9223372036854775807" });
        const refreshed = await app.request(`/socket-sessions/${id}/refresh`, { method: "POST", headers: { Cookie: cookie } });
        expect(refreshed.status).toBe(200);
        expect(await refreshed.json()).toMatchObject({ id });
        expect((await app.request(`/socket-sessions/${id}`, { method: "DELETE", headers: { Cookie: cookie } })).status).toBe(204);
        await closed;
        expect((await app.request(`/socket-sessions/${id}/refresh`, { method: "POST", headers: { Cookie: cookie } })).status).toBe(404);
    });

    it("authenticates via cookie and publishes the committed users version", async () => {
        expect((await app.request("/socket-sessions", { method: "POST" })).status).toBe(401);
        const cookie = await login("admin");
        const id = await createSession(cookie);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: cookie } });
        await once(socket, "open");
        const acknowledged = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["users"] }));
        expect(JSON.parse((await acknowledged)[0].toString())).toEqual({ subscribed: ["users"] });

        const refresh = await app.request(`/socket-sessions/${id}/refresh`, { method: "POST", headers: { Cookie: cookie } });
        expect(refresh.status).toBe(200);
        const updated = once(socket, "message");
        const created = await app.request("/users", {
            method: "POST", ...json({ username: "new-cvz", password: PASSWORD, active: true, roles: ["CVZ"] }, cookie)
        });
        expect(created.status).toBe(201);
        const users = await app.request("/users", { headers: { Cookie: cookie } });
        expect(JSON.parse((await updated)[0].toString())).toEqual({ entity: "users", version: users.headers.get("Data-Version") });

        const closed = once(socket, "close");
        expect((await app.request(`/socket-sessions/${id}`, { method: "DELETE", headers: { Cookie: cookie } })).status).toBe(204);
        await closed;
    });

    it("counts pending sessions against the per-account limit and frees their slots when closed", async () => {
        const cookie = await login("admin");
        const id = await createSession(cookie);
        await createSession(cookie);
        await createSession(cookie);
        const rejected = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: cookie } });
        expect(rejected.status).toBe(429);
        expect(await rejected.json()).toMatchObject({ code: "SOCKET_CONNECTION_LIMIT_REACHED" });

        expect((await app.request(`/socket-sessions/${id}`, { method: "DELETE", headers: { Cookie: cookie } })).status).toBe(204);
        await createSession(cookie);
    });

    it("keeps reserved global capacity available for its owner", async () => {
        await app.close();
        app = await createAuthTestApp(new DefaultSocketSessionsService({
            ...SOCKET_DEFAULTS, maxConnections: 2, reservedConnections: new Map([[CVZ_ID, 1]])
        }));
        const admin = await login("admin");
        const cvz = await login("cvz");
        await createSession(admin);
        const rejected = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: admin } });
        expect(rejected.status).toBe(429);
        expect(await rejected.json()).toMatchObject({ code: "SOCKET_CONNECTION_CAPACITY_REACHED" });
        await createSession(cvz);
    });

    it("expires an inactive subscription and releases its slot before the access token expires", async () => {
        await app.close();
        app = await createAuthTestApp(new DefaultSocketSessionsService({
            ...SOCKET_DEFAULTS, maxConnectionsPerUser: 1, inactivityTimeout: 200, reservedConnections: new Map()
        }));
        const cookie = await login("admin");
        const id = await createSession(cookie);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: cookie } });
        const closed = once(socket, "close");
        await once(socket, "open");
        const acknowledged = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["users"] }));
        expect(JSON.parse((await acknowledged)[0].toString())).toEqual({ subscribed: ["users"] });
        await closed;
        await createSession(cookie);
    });

    it("closes a connection that stops answering pings", async () => {
        await app.close();
        app = await createAuthTestApp(undefined, 25);
        vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
        const cookie = await login("admin");
        const id = await createSession(cookie);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, {
            origin: APP_ORIGIN, headers: { Cookie: cookie }, autoPong: false
        });
        const closed = once(socket, "close");
        await once(socket, "open");
        const acknowledged = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["users"] }));
        expect(JSON.parse((await acknowledged)[0].toString())).toEqual({ subscribed: ["users"] });
        const ping = once(socket, "ping");
        vi.advanceTimersByTime(30_000);
        await ping;
        expect((await closed)[0]).toBe(1006);
    });

    it("rejects foreign origins, cross-account sessions and subscriptions outside the user's role", async () => {
        const admin = await login("admin");
        const cvz = await login("cvz");
        const adminId = await createSession(admin);
        const foreign = new WebSocket(`${app.socketUrl}/events/${adminId}`, {
            origin: "https://foreign.example", headers: { Cookie: admin }
        });
        const [, rejection] = await once(foreign, "unexpected-response");
        expect(rejection.statusCode).toBe(403);
        rejection.resume();
        foreign.on("error", () => {});
        foreign.terminate();

        const other = new WebSocket(`${app.socketUrl}/events/${adminId}`, { origin: APP_ORIGIN, headers: { Cookie: cvz } });
        const otherRejection = once(other, "message");
        expect(JSON.parse((await otherRejection)[0].toString())).toMatchObject({ code: "SOCKET_SESSION_NOT_FOUND" });
        expect((await app.request(`/socket-sessions/${adminId}/refresh`, { method: "POST", headers: { Cookie: cvz } })).status).toBe(404);

        const id = await createSession(cvz);
        const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: cvz } });
        await once(socket, "open");
        const denied = once(socket, "message");
        socket.send(JSON.stringify({ entities: ["users"] }));
        expect(JSON.parse((await denied)[0].toString())).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
    });
});
