import pgPromise from "pg-promise";
import { afterEach, describe, expect, it, vi } from "vitest";
import PostgresSocketNotifications from "../../../../src/utils/connection/postgres/postgres-socket-notifications.js";
import type { PostgresNotificationConnection, PostgresSocketNotificationsDependencies } from "../../../../src/types/utils/postgres-socket-notifications.js";

vi.mock("../../../../src/utils/logger/logger.js", () => ({
    default: { getLogger: () => ({ warn: vi.fn() }) }
}));

const { pg } = pgPromise();
const SECRET = "shared-test-secret";

function replica(secret = SECRET) {
    const client = new pg.Client({});
    const none = vi.fn().mockResolvedValue(undefined);
    const done = vi.fn().mockResolvedValue(undefined);
    const socketSessionsFacade = { notify: vi.fn(), notifyVersions: vi.fn() };
    const onListening = vi.fn();
    const connect = vi.fn<PostgresSocketNotificationsDependencies["db"]["connect"]>();
    connect.mockResolvedValue({ client, none, done });
    const notifications = new PostgresSocketNotifications({ db: { connect }, secret, socketSessionsFacade, onListening });
    return { notifications, client, connect, none, done, socketSessionsFacade, onListening };
}

afterEach(() => {
    vi.useRealTimers();
});

describe("PostgreSQL socket notifications", () => {
    it("queues events on the write transaction and delivers them to each replica listening on the channel", async () => {
        const first = replica();
        const second = replica();
        const unrelated = replica("different-test-secret");
        const replicas = [first, second, unrelated];
        const event = { versions: { users: "124" } };
        const clientTx = { one: vi.fn().mockResolvedValue({}) };

        try {
            for (const { notifications } of replicas) {
                notifications.start();
            }

            await Promise.resolve();
            await first.notifications.publish({ clientTx, event: { versions: {} } });
            await first.notifications.publish({ clientTx, event });
            expect(clientTx.one).toHaveBeenCalledTimes(1);
            expect(first.socketSessionsFacade.notifyVersions).not.toHaveBeenCalled();
            expect(second.socketSessionsFacade.notify).not.toHaveBeenCalled();
            for (const [sql, [channel, payload]] of clientTx.one.mock.calls) {
                expect(sql).toBe("select pg_notify($1, $2)");
                expect(payload).not.toContain("124");
                for (const { client, none } of replicas) {
                    expect(none).toHaveBeenCalledWith("listen $1:name", [channel]);
                    client.emit("notification", { channel, payload });
                }
            }

            for (const { socketSessionsFacade } of [first, second]) {
                expect(socketSessionsFacade.notifyVersions).toHaveBeenCalledExactlyOnceWith(event);
                expect(socketSessionsFacade.notify).not.toHaveBeenCalled();
            }

            expect(unrelated.socketSessionsFacade.notifyVersions).not.toHaveBeenCalled();
            expect(unrelated.socketSessionsFacade.notify).not.toHaveBeenCalled();
        } finally {
            await Promise.all(replicas.map(({ notifications }) => notifications.close()));
        }
    });

    it("reconnects after losing the listener and requests one resynchronization when LISTEN succeeds again", async () => {
        vi.useFakeTimers();
        const { notifications, client, connect, none, done, onListening } = replica();
        try {
            notifications.start();
            await vi.advanceTimersByTimeAsync(0);
            expect(connect).toHaveBeenCalledTimes(1);
            expect(client.listenerCount("notification")).toBe(1);
            expect(onListening).toHaveBeenCalledTimes(1);

            const [options] = connect.mock.calls[0];
            options?.onLost?.(new Error("connection lost"), { client, cn: "", dc: undefined, start: new Date() });
            expect(done).toHaveBeenCalledTimes(1);
            expect(client.listenerCount("notification")).toBe(0);
            expect(onListening).toHaveBeenCalledTimes(1);
            await vi.advanceTimersByTimeAsync(5_000);
            expect(connect).toHaveBeenCalledTimes(2);
            expect(client.listenerCount("notification")).toBe(1);
            expect(none).toHaveBeenCalledTimes(2);
            expect(onListening).toHaveBeenCalledTimes(2);
        } finally {
            await notifications.close();
        }
    });
    it("releases a connection that completes after the listener was closed", async () => {
        const { notifications, client, connect, none, done, onListening } = replica();
        const pending = Promise.withResolvers<PostgresNotificationConnection>();
        connect.mockReturnValueOnce(pending.promise);
        notifications.start();
        await notifications.close();
        pending.resolve({ client, none, done });
        await Promise.resolve();
        expect(done).toHaveBeenCalledOnce();
        expect(none).not.toHaveBeenCalled();
        expect(onListening).not.toHaveBeenCalled();
        expect(client.listenerCount("notification")).toBe(0);
    });

    it("cancels retries when closed after a connection failure", async () => {
        vi.useFakeTimers();
        const { notifications, connect } = replica();
        connect.mockRejectedValueOnce(new Error("Database unavailable"));
        notifications.start();
        await vi.advanceTimersByTimeAsync(0);
        await notifications.close();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(connect).toHaveBeenCalledOnce();
    });

    it("dispatches shared gift notices through the existing replica channel", async () => {
        const first = replica();
        const second = replica();
        const event = { versions: { gifts: "9223372036854775807" } };
        const clientTx = { one: vi.fn().mockResolvedValue({}) };
        try {
            first.notifications.start();
            second.notifications.start();
            await Promise.resolve();
            await first.notifications.publish({ clientTx, event });
            expect(first.socketSessionsFacade.notify).not.toHaveBeenCalled();
            for (const [, [channel, payload]] of clientTx.one.mock.calls) {
                first.client.emit("notification", { channel, payload });
                second.client.emit("notification", { channel, payload });
            }

            expect(first.socketSessionsFacade.notifyVersions).toHaveBeenCalledExactlyOnceWith(event);
            expect(second.socketSessionsFacade.notifyVersions).toHaveBeenCalledExactlyOnceWith(event);
            expect(second.socketSessionsFacade.notify).not.toHaveBeenCalled();
        } finally {
            await first.notifications.close();
            await second.notifications.close();
        }
    });

});
