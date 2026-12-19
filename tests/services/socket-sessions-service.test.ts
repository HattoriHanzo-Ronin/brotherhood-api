import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DefaultSocketSessionsService from "../../src/services/impl/default-socket-sessions-service.js";
import type { VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";

vi.mock("../../src/utils/logger/logger.js", () => ({ default: { getLogger: () => ({ error: vi.fn() }) } }));

const NOW = new Date("2026-12-19T12:00:00Z");
const OWNER: VerifiedAccessToken = { id: "owner", roles: ["ADMIN"], iat: NOW.getTime() / 1000, exp: NOW.getTime() / 1000 + 300 };

describe("Pending socket sessions", () => {
    let service: DefaultSocketSessionsService;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(NOW);
        service = new DefaultSocketSessionsService({
            maxConnections: 1, maxConnectionsPerUser: 1, inactivityTimeout: 900_000, reservedConnections: new Map()
        });
    });

    afterEach(() => {
        service.closeAll();
        vi.useRealTimers();
    });

    it("keeps the subscription deadline when refreshing a pending session and releases expired capacity", () => {
        const session = service.create({ authUser: OWNER });
        expect(session.expiresAt).toBe(new Date(NOW.getTime() + 30_000).toISOString());
        vi.advanceTimersByTime(20_000);
        expect(service.refresh({ id: session.id, authUser: OWNER })).toEqual(session);
        vi.advanceTimersByTime(10_000);
        expect(() => service.refresh({ id: session.id, authUser: OWNER })).toThrow(expect.objectContaining({ code: "SOCKET_SESSION_NOT_FOUND" }));
        expect(service.create({ authUser: OWNER }).id).not.toBe(session.id);
    });

    it("caps a pending session at access expiration", () => {
        const session = service.create({ authUser: { ...OWNER, exp: OWNER.iat + 5 } });
        expect(session.expiresAt).toBe(new Date(NOW.getTime() + 5_000).toISOString());
        vi.advanceTimersByTime(5_000);
        expect(() => service.close({ id: session.id, authUser: OWNER })).toThrow(expect.objectContaining({ code: "SOCKET_SESSION_NOT_FOUND" }));
        expect(service.create({ authUser: OWNER }).id).not.toBe(session.id);
    });
});
