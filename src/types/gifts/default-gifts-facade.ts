import type SocketNotificationsPublisher from "../socket-sessions/socket-notifications-publisher.js";
import type DataVersionsFacade from "../../facades/data-versions-facade.js";
import type GiftsService from "../../services/gifts-service.js";

export type GiftsFacadeDependencies<Transaction> = {
    socketNotificationsPublisher: SocketNotificationsPublisher<Transaction>;
    giftsService: GiftsService<Transaction>;
    dataVersionsFacade: DataVersionsFacade<Transaction>;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
