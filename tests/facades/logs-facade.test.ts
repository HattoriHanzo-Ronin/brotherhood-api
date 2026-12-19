import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DefaultLogsFacade from "../../src/facades/impl/default-logs-facade.js";
import type LogsService from "../../src/services/logs-service.js";
import type { VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";

const { warn } = vi.hoisted(() => ({ warn: vi.fn() }));
vi.mock("../../src/utils/logger/logger.js", () => ({ default: { getLogger: () => ({ warn }) } }));

const ADMIN: VerifiedAccessToken = { id: "admin", roles: ["ADMIN"], scope: ["ADMIN"], iat: 1, exp: 2 };

describe("Log watcher lifecycle", () => {
    let facade: DefaultLogsFacade;
    const listLogDates = vi.fn<LogsService["listLogDates"]>();

    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        listLogDates.mockReset().mockResolvedValue({ dates: [], version: "initial" });
        facade = new DefaultLogsFacade({
            logsService: { listLogDates, readLogPage: vi.fn<LogsService["readLogPage"]>() },
            socketSessionsFacade: { notify: vi.fn() }
        });
    });

    afterEach(() => {
        facade.stopWatching();
        vi.useRealTimers();
    });

    it("logs a repeated watcher failure once and allows a new warning after recovery", async () => {
        await facade.getLogs({ authUser: ADMIN });
        const failure = new Error("Log directory unavailable");
        listLogDates.mockRejectedValueOnce(failure).mockRejectedValueOnce(failure);
        await vi.advanceTimersByTimeAsync(10_000);
        expect(warn).toHaveBeenCalledOnce();
        expect(warn).toHaveBeenCalledWith(expect.objectContaining({ event: "logs.watch.failed", error: failure }));
        await vi.advanceTimersByTimeAsync(5_000);
        listLogDates.mockRejectedValueOnce(failure);
        await vi.advanceTimersByTimeAsync(5_000);
        expect(warn).toHaveBeenCalledTimes(2);
    });

    it("cancels checks when stopped and permits starting a new watcher on the next read", async () => {
        await facade.getLogs({ authUser: ADMIN });
        facade.stopWatching();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(listLogDates).toHaveBeenCalledOnce();
        await facade.getLogs({ authUser: ADMIN });
        await vi.advanceTimersByTimeAsync(5_000);
        expect(listLogDates).toHaveBeenCalledTimes(3);
    });
});
