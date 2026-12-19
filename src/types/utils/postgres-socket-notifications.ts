import type { IDatabase } from "pg-promise";
import type SocketSessionsFacade from "../../facades/socket-sessions-facade.js";

type PgConnection = Awaited<ReturnType<IDatabase<unknown>["connect"]>>;

export type PostgresNotificationConnection = {
    client: Pick<PgConnection["client"], "on" | "off">;
    none: PgConnection["none"];
    done: PgConnection["done"];
};

export type PostgresSocketNotificationsDependencies = {
    db: { connect: (options: Parameters<IDatabase<unknown>["connect"]>[0]) => Promise<PostgresNotificationConnection> };
    socketSessionsFacade: Pick<SocketSessionsFacade<unknown>, "notify" | "notifyVersions">;
    secret: string;
    onListening: () => void;
};

export type PostgresNotification = { channel: string; payload?: string };
export type PostgresNotificationAttempt = { release?: () => Promise<void> };
