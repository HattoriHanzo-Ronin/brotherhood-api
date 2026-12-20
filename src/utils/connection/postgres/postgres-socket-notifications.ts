import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import type { ITask } from "pg-promise";
import { z } from "zod";
import { SOCKET_ENTITY } from "../../../config/constants.js";
import LOG_EVENT from "../../../config/log-events.js";
import type SocketNotificationsPublisher from "../../../types/socket-sessions/socket-notifications-publisher.js";
import type { PublishSocketNotificationParams, SocketNotificationEvent } from "../../../types/socket-sessions/socket-notifications-publisher.js";
import type { PostgresNotification, PostgresNotificationAttempt, PostgresNotificationConnection, PostgresSocketNotificationsDependencies } from "../../../types/utils/postgres-socket-notifications.js";
import Logger from "../../logger/logger.js";

const { users, gifts } = SOCKET_ENTITY;

/**
 * Publishes transactional socket notifications and listens on a dedicated PostgreSQL connection
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresSocketNotifications implements SocketNotificationsPublisher<ITask<unknown>> {
    private static readonly LOGGER = Logger.getLogger(PostgresSocketNotifications);
    private static readonly CHANNEL = "brotherhood_api_socket_events_v1";
    private static readonly RETRY_DELAY = 5_000;
    private static readonly NONCE_LENGTH = 12;
    private static readonly TAG_LENGTH = 16;
    private static readonly EVENT_SCHEMA = z.strictObject({
        versions: z.partialRecord(z.enum([users, gifts]), z.string())
    });

    private readonly key: Buffer;
    private attempt?: PostgresNotificationAttempt;
    private retry?: NodeJS.Timeout;
    private interrupted = false;

    constructor(private readonly dependencies: PostgresSocketNotificationsDependencies) {
        this.key = createHmac("sha256", dependencies.secret).update(PostgresSocketNotifications.CHANNEL).digest();
    }

    async publish({ clientTx, event }: PublishSocketNotificationParams<Pick<ITask<unknown>, "one">>) {
        if (Object.keys(event.versions).length === 0) {
            return;
        }

        const payload = this.encode(event);
        await clientTx.one("select pg_notify($1, $2)", [PostgresSocketNotifications.CHANNEL, payload]);
    }

    /**
     * Starts the PostgreSQL notification listener
     */
    start(): void {
        if (!this.attempt && !this.retry) {
            void this.connect();
        }
    }

    /**
     * Stops the listener and releases its connection
     */
    async close(): Promise<void> {
        clearTimeout(this.retry);
        this.retry = undefined;
        const attempt = this.attempt;
        this.attempt = undefined;
        await attempt?.release?.();
    }

    private async connect(): Promise<void> {
        const attempt: PostgresNotificationAttempt = {};
        this.attempt = attempt;
        try {
            const connection = await this.dependencies.db.connect({
                direct: true,
                onLost: (error: unknown) => {
                    this.connectionLost(attempt, error);
                }
            });
            if (this.attempt !== attempt) {
                await this.release(connection);
                return;
            }

            const onNotification = ({ channel, payload }: PostgresNotification): void => {
                if (this.attempt === attempt && channel === PostgresSocketNotifications.CHANNEL && payload) {
                    this.receive(payload);
                }
            };
            connection.client.on("notification", onNotification);
            attempt.release = () => {
                connection.client.off("notification", onNotification);
                return this.release(connection);
            };
            await connection.none("listen $1:name", [PostgresSocketNotifications.CHANNEL]);
            if (this.attempt === attempt) {
                this.interrupted = false;
                this.dependencies.onListening();
            }
        } catch (error) {
            this.connectionLost(attempt, error);
        }
    }

    private connectionLost(attempt: PostgresNotificationAttempt, error: unknown): void {
        if (this.attempt !== attempt) {
            return;
        }

        this.attempt = undefined;
        if (!this.interrupted) {
            PostgresSocketNotifications.LOGGER.warn({
                event: LOG_EVENT.socketFailure,
                message: "PostgreSQL socket notification listener failed",
                error
            });
        }

        this.interrupted = true;
        void attempt.release?.();

        this.retry = setTimeout(() => {
            this.retry = undefined;
            this.start();
        }, PostgresSocketNotifications.RETRY_DELAY).unref();
    }

    private async release(connection: PostgresNotificationConnection): Promise<void> {
        try {
            await connection.done();
        } catch (error) {
            PostgresSocketNotifications.LOGGER.warn({
                event: LOG_EVENT.socketFailure,
                message: "Failed to release PostgreSQL socket notification connection",
                error
            });
        }
    }

    private receive(payload: string): void {
        const event = this.decode(payload);
        if (!event) {
            return;
        }

        const { socketSessionsFacade } = this.dependencies;
        socketSessionsFacade.notifyVersions(event);
    }

    private encode(event: SocketNotificationEvent): string {
        const nonce = randomBytes(PostgresSocketNotifications.NONCE_LENGTH);
        const cipher = createCipheriv("aes-256-gcm", this.key, nonce);
        const encrypted = Buffer.concat([cipher.update(JSON.stringify(event)), cipher.final()]);
        return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString("base64url");
    }

    private decode(payload: string): SocketNotificationEvent | undefined {
        const { NONCE_LENGTH, TAG_LENGTH } = PostgresSocketNotifications;
        const message = Buffer.from(payload, "base64url");
        const encryptedStart = NONCE_LENGTH + TAG_LENGTH;
        if (message.length <= encryptedStart) {
            return undefined;
        }

        try {
            const nonce = message.subarray(0, NONCE_LENGTH);
            const decipher = createDecipheriv("aes-256-gcm", this.key, nonce);
            decipher.setAuthTag(message.subarray(NONCE_LENGTH, encryptedStart));
            const json = Buffer.concat([decipher.update(message.subarray(encryptedStart)), decipher.final()]).toString();
            const decoded: unknown = JSON.parse(json);
            return PostgresSocketNotifications.EVENT_SCHEMA.safeParse(decoded).data;
        } catch {
            return undefined;
        }
    }
}
