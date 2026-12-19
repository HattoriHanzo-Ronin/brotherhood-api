import { once } from "node:events";
import { appendFile, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebSocket } from "ws";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { APP_ORIGIN, PASSWORD, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

const DATE = "2026-12-11";
const PAGE_PATH = `/logs?date=${DATE}`;

describe("Logs HTTP", () => {
    let directory: string;
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response)[0];
    }

    async function writeLogs(date: string, lines: string): Promise<string> {
        const month = join(directory, date.slice(0, 7));
        await mkdir(month, { recursive: true });
        const file = join(month, `${date}.log`);
        await writeFile(file, lines);
        return file;
    }

    function record(index: number, level = "error") {
        return {
            timestamp: `${DATE}T00:00:${String(index).padStart(2, "0")}.000Z`,
            level,
            service: "main-api",
            source: "Middlewares",
            event: "http.request.failed",
            message: `Event ${index}`,
            httpPath: "/town-characters/example/interactions"
        };
    }

    beforeEach(async () => {
        directory = await mkdtemp(join(tmpdir(), "brotherhood-api-log-listing-"));
        app = await createAuthTestApp(undefined, undefined, directory);
    });

    afterEach(async () => {
        await app.close();
        await rm(directory, { recursive: true, force: true });
    });

    it("requires both the ADMIN role and ADMIN scope to read local logs", async () => {
        expect((await app.request("/logs")).status).toBe(401);
        for (const username of ["cvz", "scoped"]) {
            const access = await login(username);
            const response = await app.request("/logs", { headers: { Cookie: access } });
            expect(response.status).toBe(403);
            expect(await response.json()).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
        }

    });

    it.each(["HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])("rejects %s after checking access", async (method) => {
        const access = await login("admin");
        const response = await app.request("/logs", { method, headers: { Cookie: access } });
        expect(response.status).toBe(405);
        expect(response.headers.get("Allow")).toBe("GET");
    });

    it("returns 404 for an unknown log route before authentication", async () => {
        expect((await app.request("/logs/unknown")).status).toBe(404);
    });

    it("orders equal timestamps by file position and handles empty or out-of-range pages", async () => {
        const access = await login("admin");
        const headers = { Cookie: access };
        await writeLogs(DATE, "");
        expect(await (await app.request(PAGE_PATH, { headers })).json())
            .toEqual({ records: [], nextPage: null, totalPages: 0 });
        const first = record(0);
        const second = record(2);
        const last = { ...record(1), timestamp: second.timestamp };
        await writeLogs(DATE, [first, second, last].map((entry) => JSON.stringify(entry)).join("\n") + "\n");
        expect(await (await app.request(PAGE_PATH, { headers })).json())
            .toEqual({ records: [last, second, first], nextPage: null, totalPages: 1 });
        expect(await (await app.request(`${PAGE_PATH}&page=2`, { headers })).json())
            .toEqual({ records: [], nextPage: null, totalPages: 1 });
    });

    it("lists available dates and returns filtered pages with a conditional ETag", async () => {
        const access = await login("admin");
        const headers = { Cookie: access };
        const empty = await app.request("/logs", { headers });
        expect(await empty.json()).toEqual([]);
        await writeLogs("2026-11-30", "");
        const records = Array.from({ length: 12 }, (_, index) => record(index, index === 11 ? "warn" : "error"));
        const file = await writeLogs(DATE, records.map((entry) => JSON.stringify(entry)).join("\n") + "\n");
        await writeLogs("2026-12-99", "");

        const dates = await app.request("/logs?service=main-api", { headers });
        expect(await dates.json()).toEqual([DATE, "2026-11-30"]);
        expect(dates.headers.get("Cache-Control")).toBe("no-store");
        expect(dates.headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");

        const filter = `${PAGE_PATH}&level=error`;
        const first = await app.request(filter, { headers });
        expect(first.status).toBe(200);
        expect(first.headers.get("Data-Version")).toBe(dates.headers.get("Data-Version"));
        expect(await first.json()).toEqual({ records: records.slice(1, 11).reverse(), nextPage: 2, totalPages: 2 });
        const etag = first.headers.get("ETag");
        expect(etag).toMatch(/^"[a-f0-9]{64}"$/);

        const second = await app.request(`${filter}&page=2`, { headers: { ...headers, "If-None-Match": etag ?? "" } });
        expect(second.status).toBe(200);
        expect(await second.json()).toEqual({ records: [records[0]], nextPage: null, totalPages: 2 });

        const conditional = { ...headers, "If-None-Match": etag ?? "" };
        const unchanged = await app.request(filter, { headers: conditional });
        expect(unchanged.status).toBe(304);
        expect(await unchanged.text()).toBe("");

        await appendFile(file, JSON.stringify(record(12)) + "\n");
        const updated = await app.request(filter, { headers: conditional });
        expect(updated.status).toBe(200);
        expect(updated.headers.get("ETag")).not.toBe(etag);
        expect(updated.headers.get("Data-Version")).not.toBe(dates.headers.get("Data-Version"));
        expect((await updated.json()).records[0]).toEqual(record(12));
    });

    it("rejects malformed queries and decouples unavailable files from unexpected read failures", async () => {
        const access = await login("admin");
        const headers = { Cookie: access };
        for (const query of [
            "?page=2", "?level=error", "?service=other", "?date=2026-02-30", "?date=..%2F..%2Ftest",
            `?date=${DATE}&page=0`, `?date=${DATE}&level=verbose`
        ]) {
            const response = await app.request(`/logs${query}`, { headers });
            expect(response.status).toBe(400);
            expect(await response.json()).toMatchObject({ code: "VALIDATION_FAILED" });
        }

        const missing = await app.request(PAGE_PATH, { headers });
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "LOGS_NOT_FOUND" });
        const other = await writeLogs("2026-12-10", JSON.stringify(record(0)) + "\n");
        const path = join(directory, "2026-12", `${DATE}.log`);
        await symlink(other, path);
        const linked = await app.request(PAGE_PATH, { headers });
        expect(linked.status).toBe(404);
        expect(await linked.json()).toMatchObject({ code: "LOGS_NOT_FOUND" });

        await rm(path);
        await writeLogs(DATE, "invalid JSON\n");
        const malformed = await app.request(PAGE_PATH, { headers });
        expect(malformed.status).toBe(500);
        expect(await malformed.json()).toMatchObject({ code: "LOGS_READ_FAILED" });
    });

    it("publishes the new Data-Version over WebSocket to administrators with ADMIN scope", async () => {
        async function subscribe(username: string): Promise<{ socket: WebSocket; access: string; message: unknown }> {
            const access = await login(username);
            const session = await app.request("/socket-sessions", { method: "POST", headers: { Cookie: access } });
            expect(session.status).toBe(201);
            const { id } = await session.json();
            const socket = new WebSocket(`${app.socketUrl}/events/${id}`, { origin: APP_ORIGIN, headers: { Cookie: access } });
            await once(socket, "open");
            const response = once(socket, "message");
            socket.send(JSON.stringify({ entities: ["logs"] }));
            const [payload] = await response;
            const message: unknown = JSON.parse(payload.toString());
            return { socket, access, message };
        }

        for (const username of ["cvz", "scoped"]) {
            const { message } = await subscribe(username);
            expect(message).toMatchObject({ code: "ACL_PERMISSION_DENIED" });
        }

        const { socket, access, message } = await subscribe("admin");
        expect(message).toEqual({ subscribed: ["logs"] });
        const headers = { Cookie: access };
        const file = await writeLogs(DATE, JSON.stringify(record(1)) + "\n");
        const initial = await app.request("/logs", { headers });
        const version = initial.headers.get("Data-Version");

        const notification = once(socket, "message");
        await appendFile(file, JSON.stringify(record(2)) + "\n");
        const [payload] = await notification;
        const latest = await app.request("/logs", { headers });
        expect(latest.headers.get("Data-Version")).not.toBe(version);
        expect(JSON.parse(payload.toString())).toEqual({
            entity: "logs",
            service: "main-api",
            version: latest.headers.get("Data-Version")
        });
    }, 10_000);
});
