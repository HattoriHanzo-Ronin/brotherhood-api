import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import CvzEventsController from "../../src/controllers/cvz-events-controller.js";
import DefaultCvzEventsFacade from "../../src/facades/impl/default-cvz-events-facade.js";
import DefaultCvzEventsService from "../../src/services/impl/default-cvz-events-service.js";
import createCvzEventsModel from "../fixtures/cvz-events-model.js";
import type { CvzEvent } from "../../src/types/cvz-events/cvz-events-model.js";
import { cookies, createAuthTestApp, json, PASSWORD } from "../fixtures/auth-app.js";

const EVENT = { name: "Festival", start_date: "2026-12-20", end_date: "2026-12-20" };

describe("CVZ events HTTP", () => {
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;
    let records: Map<string, CvzEvent>;

    beforeEach(async () => {
        records = new Map();
        let pendingTransaction = Promise.resolve();
        function tx<Result>(callback: (clientTx: { events: Map<string, CvzEvent> }) => Result | Promise<Result>): Promise<Result> {
            const transaction = pendingTransaction.then(async () => {
                const clientTx = { events: new Map(records) };
                const result = await callback(clientTx);
                records = clientTx.events;
                return result;
            });
            pendingTransaction = transaction.then(() => undefined, () => undefined);
            return transaction;
        }

        const cvzEventsFacade = new DefaultCvzEventsFacade({
            cvzEventsService: new DefaultCvzEventsService({ cvzEventsModel: createCvzEventsModel() }),
            readSnapshot: (callback) => callback({ events: records }), tx
        });
        app = await createAuthTestApp(undefined, undefined, undefined, undefined, undefined, undefined, undefined,
            new CvzEventsController({ cvzEventsFacade }));
    });
    afterEach(async () => app.close());

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response).join("; ");
    }

    it("requires both ADMIN and CVZ for listing, creating and updating events", async () => {
        for (const username of [null, "admin", "cvz", "scoped", "manager"]) {
            const cookie = username ? await login(username) : undefined;
            const expected = username === "manager" ? [200, 201, 404, 404] : username ? [403, 403, 403, 403] : [401, 401, 401, 401];
            const responses = [
                await app.request("/cvz-events", json(undefined, cookie)),
                await app.request("/cvz-events", { method: "POST", ...json(EVENT, cookie) }),
                await app.request(`/cvz-events/${randomUUID()}`, { method: "PATCH", ...json({ name: "New" }, cookie) }),
                await app.request(`/cvz-events/${randomUUID()}`, { method: "PUT", ...json({ name: "New" }, cookie) })
            ];
            expect(responses.map(({ status }) => status)).toEqual(expected);
        }
    });

    it("reserves the game HTTP endpoints for cvz-events and leaves no legacy REST alias", async () => {
        const cookie = await login("manager");
        for (const [method, path, body] of [
            ["GET", "/events", undefined],
            ["POST", "/events", EVENT],
            ["PATCH", `/events/${randomUUID()}`, { name: "Renamed" }],
            ["PUT", `/events/${randomUUID()}`, { name: "Renamed" }]
        ] as const) {
            expect((await app.request(path, { method, ...json(body, cookie) })).status).toBe(404);
        }

        expect((await app.request("/cvz-events", json(undefined, cookie))).status).toBe(200);
    });

    it("allows duplicate names and inclusive same-day dates, lists and partially edits the existing event", async () => {
        const cookie = await login("manager");
        const first = await app.request("/cvz-events", { method: "POST", ...json(EVENT, cookie) });
        const created: CvzEvent = await first.json();
        const second = await app.request("/cvz-events", { method: "POST", ...json(EVENT, cookie) });
        expect(first.status).toBe(201);
        expect(second.status).toBe(201);
        expect((await second.json()).id).not.toBe(created.id);
        const updated = await app.request(`/cvz-events/${created.id}`, { method: "PATCH", ...json({ end_date: "2026-12-25" }, cookie) });
        expect(await updated.json()).toEqual({ ...created, end_date: "2026-12-25" });
        const renamed = await app.request(`/cvz-events/${created.id}`, { method: "PUT", ...json({ name: "Winter" }, cookie) });
        expect(await renamed.json()).toEqual({ ...created, name: "Winter", end_date: "2026-12-25" });
        expect((await (await app.request("/cvz-events", json(undefined, cookie))).json())).toHaveLength(2);
    });

    it("validates concurrent partial edits against the latest committed dates", async () => {
        const cookie = await login("manager");
        const response = await app.request("/cvz-events", { method: "POST", ...json({ ...EVENT, end_date: "2026-12-25" }, cookie) });
        const created: CvzEvent = await response.json();
        const responses = await Promise.all([
            app.request(`/cvz-events/${created.id}`, { method: "PATCH", ...json({ start_date: "2026-12-24" }, cookie) }),
            app.request(`/cvz-events/${created.id}`, { method: "PUT", ...json({ end_date: "2026-12-21" }, cookie) })
        ]);
        expect(responses.map(({ status }) => status).sort()).toEqual([200, 400]);
        const current = records.get(created.id);
        expect(current).toBeDefined();
        expect(current && current.start_date <= current.end_date).toBe(true);
    });

    it("rejects malformed dates, empty edits and reversed partial ranges before writing", async () => {
        const cookie = await login("manager");
        for (const event of [
            { ...EVENT, name: " " }, { ...EVENT, name: "x".repeat(101) },
            { ...EVENT, start_date: "2026-02-30" }, { ...EVENT, end_date: "2026-12-20T00:00:00Z" },
            { ...EVENT, start_date: "2026-12-21" }
        ]) {
            expect((await app.request("/cvz-events", { method: "POST", ...json(event, cookie) })).status).toBe(400);
        }

        const response = await app.request("/cvz-events", { method: "POST", ...json(EVENT, cookie) });
        const created: CvzEvent = await response.json();
        for (const data of [{}, { start_date: null }, { start_date: "2026-12-21" }, { end_date: "2026-12-19" }]) {
            expect((await app.request(`/cvz-events/${created.id}`, { method: "PATCH", ...json(data, cookie) })).status).toBe(400);
        }

        expect(records.get(created.id)).toEqual(created);
        const invalidRange = await app.request(`/cvz-events/${created.id}`, { method: "PUT", ...json({ end_date: "2026-12-19" }, cookie) });
        expect(await invalidRange.json()).toMatchObject({ code: "VALIDATION_FAILED", details: [{ field: "end_date" }] });
        const missing = await app.request(`/cvz-events/${randomUUID()}`, { method: "PATCH", ...json({ name: "Missing" }, cookie) });
        expect(missing.status).toBe(404);
        expect(await missing.json()).toMatchObject({ code: "EVENT_NOT_FOUND" });
        expect((await app.request("/cvz-events/not-a-uuid", { method: "PATCH", ...json({ name: "X" }, cookie) })).status).toBe(400);
        expect((await app.request(`/cvz-events/${created.id}`, { method: "DELETE", ...json(undefined, cookie) })).status).toBe(404);
        expect((await app.request("/cvz-events/unknown/path")).status).toBe(404);
        expect((await app.request("/cvz-events", { method: "POST", ...json(EVENT, cookie), headers: {
            ...json(EVENT, cookie).headers, Origin: "https://foreign.example"
        } })).status).toBe(403);
    });
});
