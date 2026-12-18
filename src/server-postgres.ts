import { createServer } from "node:http";
import pgPromise, { type ITask } from "pg-promise";
import createApp from "./app.js";
import ENV from "./config/environment.js";
import LOG_EVENT from "./config/log-events.js";
import SECRETS from "./config/secrets.js";
import DefaultDataVersionsModel from "./models/impl/postgres/data-versions/default-data-versions-model.js";
import DefaultDataVersionsService from "./services/impl/default-data-versions-service.js";
import DefaultDataVersionsFacade from "./facades/impl/default-data-versions-facade.js";
import PostgresClient from "./utils/connection/postgres/postgres-client.js";
import Logger from "./utils/logger/logger.js";

const { serviceStartFailed } = LOG_EVENT;
const { port, dbHost, dbPort, dbUser, dbName } = ENV;
const { passDb } = SECRETS;
const logger = Logger.getLogger({ name: "server" });

const db = PostgresClient.create({ dbHost, dbPort, dbUser, dbName, passDb });
const dataVersionsFacade = new DefaultDataVersionsFacade({
    dataVersionsService: new DefaultDataVersionsService({ dataVersionsModel: new DefaultDataVersionsModel() })
});
const { TransactionMode, isolationLevel } = pgPromise.txMode;
const SNAPSHOT_MODE = new TransactionMode({ tiLevel: isolationLevel.repeatableRead, readOnly: true });
const readSnapshot = <Result>(callback: (clientTx: ITask<unknown>) => Promise<Result>) => db.tx({ mode: SNAPSHOT_MODE }, callback);
const tx = <Result>(callback: (clientTx: ITask<unknown>) => Result | Promise<Result>) => db.tx(callback);
const app = createApp();

const server = createServer(app);
server.once("error", (error) => {
    logger.error({ event: serviceStartFailed, message: "API failed to start", context: `Port: ${port}`, error });
    process.exitCode = 1;
});
server.listen(port);
