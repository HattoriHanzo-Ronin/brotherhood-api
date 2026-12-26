import type SocketNotificationsPublisher from "../socket-sessions/socket-notifications-publisher.js";
import type DataVersionsFacade from "../../facades/data-versions-facade.js";
import type CvzClanMembersService from "../../services/cvz-clan-members-service.js";

export type CvzClanMembersFacadeDependencies<Transaction> = {
    socketNotificationsPublisher: SocketNotificationsPublisher<Transaction>;
    cvzClanMembersService: CvzClanMembersService<Transaction>;
    dataVersionsFacade: DataVersionsFacade<Transaction>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
