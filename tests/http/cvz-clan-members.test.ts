import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatabaseError } from "pg-protocol";
import CvzClanMembersController from "../../src/controllers/cvz-clan-members-controller.js";
import DefaultCvzClanMembersFacade from "../../src/facades/impl/default-cvz-clan-members-facade.js";
import DefaultCvzClanMembersService from "../../src/services/impl/default-cvz-clan-members-service.js";
import PostgresErrors from "../../src/utils/error/postgres/postgres-errors.js";
import type { CvzClanMember } from "../../src/types/cvz-clan-members/cvz-clan-members-model.js";
import { cookies, createAuthTestApp, json, PASSWORD, CVZ_ID, ADMIN_ID } from "../fixtures/auth-app.js";
import type SocketNotificationsPublisher from "../../src/types/socket-sessions/socket-notifications-publisher.js";

type Transaction = { members: Map<string, CvzClanMember> };

function constraintError(code: string, constraint: string): DatabaseError {
    const error = new DatabaseError("Constraint violation", 0, "error");
    error.code = code;
    error.constraint = constraint;
    return error;
}

describe("Clan membership HTTP", () => {
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;
    let members: Map<string, CvzClanMember>;
    let publish: ReturnType<typeof vi.fn<SocketNotificationsPublisher<Transaction>["publish"]>>;

    beforeEach(async () => {
        members = new Map();
        publish = vi.fn<SocketNotificationsPublisher<Transaction>["publish"]>(async () => {});
        const cvzClanMembersFacade = new DefaultCvzClanMembersFacade<Transaction>({
            cvzClanMembersService: new DefaultCvzClanMembersService({
                cvzClanMembersModel: {
                    insert: async ({ member, clientTx }) => {
                        if (clientTx.members.has(member.user_id)) {
                            throw constraintError("23505", "cvz_clan_members_pkey");
                        }

                        if (![CVZ_ID, ADMIN_ID].includes(member.user_id)) {
                            throw constraintError("23503", "clan_members_user_id_fkey");
                        }

                        const record = { ...member, last_updated: "2026-12-26", last_officer_date: null };
                        clientTx.members.set(member.user_id, record);
                        return record;
                    },
                    update: async ({ userId, data, clientTx }) => {
                        const record = clientTx.members.get(userId);
                        if (!record) {
                            return null;
                        }

                        const updated = { ...record, ...data };
                        clientTx.members.set(userId, updated);
                        return updated;
                    }
                },
                entityError: PostgresErrors.cvzClanMembers
            }),
            dataVersionsFacade: { getById: vi.fn(), getChanged: async () => ({ users: "2" }) },
            socketNotificationsPublisher: { publish },
            tx: async (callback) => {
                const clientTx = { members: new Map(members) };
                const result = await callback(clientTx);
                members = clientTx.members;
                return result;
            }
        });
        app = await createAuthTestApp(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined,
            new CvzClanMembersController({ cvzClanMembersFacade }));
    });
    afterEach(async () => app.close());

    async function login(username = "manager"): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response).join("; ");
    }

    it("requires ADMIN and CVZ together for every mutation", async () => {
        for (const username of [null, "admin", "cvz", "scoped"]) {
            const cookie = username ? await login(username) : undefined;
            for (const method of ["POST", "PUT", "PATCH"]) {
                const response = await app.request(method === "POST" ? "/cvz-clan-members" : `/cvz-clan-members/${CVZ_ID}`, {
                    method, ...json(method === "POST" ? { user_id: CVZ_ID } : { max_wave: 1 }, cookie)
                });
                expect(response.status).toBe(username ? 403 : 401);
            }
        }
        expect(members.size).toBe(0);
        expect(publish).not.toHaveBeenCalled();
    });

    it("creates defaults, preserves large counters exactly and updates through PUT and PATCH", async () => {
        const cookie = await login();
        const created = await app.request("/cvz-clan-members", { method: "POST", ...json({ user_id: CVZ_ID }, cookie) });
        expect(created.status).toBe(201);
        expect(await created.json()).toMatchObject({ user_id: CVZ_ID, experience_contributed: "0", max_power: "0", max_wave: 0, is_officer: false, last_officer_date: null });
        for (const method of ["PUT", "PATCH"]) {
            const response = await app.request(`/cvz-clan-members/${CVZ_ID}`, {
                method, ...json({ max_power: "9223372036854775807", experience_contributed: 42, is_officer: true }, cookie)
            });
            expect(response.status).toBe(200);
            expect(await response.json()).toMatchObject({ max_power: "9223372036854775807", experience_contributed: "42", is_officer: true, max_wave: 0 });
        }
        expect(publish).toHaveBeenCalledTimes(3);
        expect(publish.mock.calls[0]).toMatchObject([{ event: { versions: { users: "2" } } }]);
    });

    it("reports duplicate membership, missing user and missing member without publishing", async () => {
        const cookie = await login();
        await app.request("/cvz-clan-members", { method: "POST", ...json({ user_id: CVZ_ID }, cookie) });
        publish.mockClear();
        for (const [path, method, body, status, code] of [
            ["/cvz-clan-members", "POST", { user_id: CVZ_ID }, 409, "CVZ_CLAN_MEMBER_ALREADY_EXISTS"],
            ["/cvz-clan-members", "POST", { user_id: "550e8400-e29b-41d4-a716-446655440000" }, 404, "USER_NOT_FOUND"],
            [`/cvz-clan-members/${ADMIN_ID}`, "PATCH", { max_wave: 20 }, 404, "CVZ_CLAN_MEMBER_NOT_FOUND"]
        ] as const) {
            const response = await app.request(path, { method, ...json(body, cookie) });
            expect(response.status).toBe(status);
            expect(await response.json()).toMatchObject({ code });
        }
        expect(publish).not.toHaveBeenCalled();
    });

    it("rejects server dates, unknown fields, invalid counters and empty updates", async () => {
        const cookie = await login();
        for (const data of [{}, { last_updated: "2026-12-26" }, { last_officer_date: null }, { user_id: CVZ_ID },
            { max_power: "9223372036854775808" }, { max_power: Number.MAX_SAFE_INTEGER + 1 }, { max_power: "x" },
            { max_wave: -1 }, { max_wave: 2147483648 }, { experience_contributed: 1.5 }, { is_officer: null }]) {
            const response = await app.request(`/cvz-clan-members/${CVZ_ID}`, { method: "PATCH", ...json(data, cookie) });
            expect(response.status).toBe(400);
        }
        expect(publish).not.toHaveBeenCalled();
    });

    it("rolls back writes when notification publication fails", async () => {
        const cookie = await login();
        publish.mockRejectedValueOnce(new Error("Notification failed"));
        const response = await app.request("/cvz-clan-members", { method: "POST", ...json({ user_id: CVZ_ID }, cookie) });
        expect(response.status).toBe(500);
        expect(members.size).toBe(0);
    });

    it("checks origin and returns 404 for undefined routes", async () => {
        const cookie = await login();
        const response = await app.request("/cvz-clan-members", {
            method: "POST", headers: { ...json(undefined, cookie).headers, Origin: "https://foreign.example" }, body: JSON.stringify({ user_id: CVZ_ID })
        });
        expect(response.status).toBe(403);
        expect((await app.request("/cvz-clan-members")).status).toBe(404);
        expect((await app.request(`/cvz-clan-members/${CVZ_ID}`, { method: "DELETE" })).status).toBe(404);
    });
});
