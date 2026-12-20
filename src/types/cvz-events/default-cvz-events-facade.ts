import type CvzEventsService from "../../services/cvz-events-service.js";

export type CvzEventsFacadeDependencies<Transaction> = {
    cvzEventsService: CvzEventsService<Transaction>;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
