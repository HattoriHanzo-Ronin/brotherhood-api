import type { SocketSessionsVersionsNotification } from "./socket-sessions-facade.js";

export type SocketNotificationEvent = SocketSessionsVersionsNotification;
export type PublishSocketNotificationParams<Transaction> = { clientTx: Transaction; event: SocketNotificationEvent };

export default interface SocketNotificationsPublisher<Transaction> {
    /**
     * Publishes an event in the same transaction as the write
     *
     * @param params.clientTx Transaction containing the write
     * @param params.event Notification for subscribers
     */
    publish(params: PublishSocketNotificationParams<Transaction>): Promise<void>;
}
