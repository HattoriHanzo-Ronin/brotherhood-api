import { createServer } from "node:http";
import Logger from "./utils/logger/logger.js";
import LOG_EVENT from "./config/log-events.js";
import createApp from "./app.js";
import ENV from "./config/environment.js";

const { port } = ENV;
const logger = Logger.getLogger({ name: "server" });
const app = createApp();
const server = createServer(app);
server.once("error", (error) => {
    logger.error({ event: LOG_EVENT.serviceStartFailed, message: "API failed to start", context: `Port: ${port}`, error });
    process.exitCode = 1;
});
server.listen(port);
