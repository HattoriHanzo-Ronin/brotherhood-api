import { createServer } from "node:http";
import pgPromise, { type ITask } from "pg-promise";
import createApp from "./app.js";
import ENV from "./config/environment.js";
import LOG_EVENT from "./config/log-events.js";
import SECRETS from "./config/secrets.js";
import AuthController from "./controllers/auth-controller.js";
import LogsController from "./controllers/logs-controller.js";
import UsersController from "./controllers/users-controller.js";
import DefaultAuthFacade from "./facades/impl/default-auth-facade.js";
import DefaultLogsFacade from "./facades/impl/default-logs-facade.js";
import DefaultUserRolesFacade from "./facades/impl/default-user-roles-facade.js";
import DefaultUsersFacade from "./facades/impl/default-users-facade.js";
import DefaultUserRolesMapper from "./mappers/impl/default-user-roles-mapper.js";
import DefaultUsersMapper from "./mappers/impl/default-users-mapper.js";
import DefaultDataVersionsModel from "./models/impl/postgres/data-versions/default-data-versions-model.js";
import DefaultDataVersionsService from "./services/impl/default-data-versions-service.js";
import DefaultDataVersionsFacade from "./facades/impl/default-data-versions-facade.js";
import DefaultSocketSessionsService from "./services/impl/default-socket-sessions-service.js";
import DefaultSocketSessionsFacade from "./facades/impl/default-socket-sessions-facade.js";
import SocketSessionsController from "./controllers/socket-sessions-controller.js";
import SocketEventsGateway from "./utils/gateways/impl/socket-events-gateway.js";
import DefaultRefreshTokensModel from "./models/impl/postgres/refresh-tokens/default-refresh-tokens-model.js";
import DefaultUsersModel from "./models/impl/postgres/users/default-users-model.js";
import DefaultUserRolesModel from "./models/impl/postgres/user-roles/default-user-roles-model.js";
import DefaultLogsService from "./services/impl/default-logs-service.js";
import DefaultRefreshTokensService from "./services/impl/default-refresh-tokens-service.js";
import DefaultUserRolesService from "./services/impl/default-user-roles-service.js";
import DefaultUsersService from "./services/impl/default-users-service.js";
import PostgresClient from "./utils/connection/postgres/postgres-client.js";
import PostgresSocketNotifications from "./utils/connection/postgres/postgres-socket-notifications.js";
import PostgresErrors from "./utils/error/postgres/postgres-errors.js";
import Logger from "./utils/logger/logger.js";
import JwtProvider from "./utils/token-providers/impl/jwt-token-provider.js";
import type { AuthAccessTokenPayload, AuthRefreshTokenPayload, VerifiedAccessToken } from "./types/auth/auth-facade.js";

const { serviceStartFailed } = LOG_EVENT;
const { port, dbHost, dbPort, dbUser, dbName, appOrigin, secureCookies, jwtAccessTokenExpiresIn, jwtRefreshTokenExpiresIn, socketSessionLimits, socketPingTimeout, logDirectory } = ENV;
const { passDb, jwtSecret, refreshJwtSecret } = SECRETS;
const lifetimes = { access: jwtAccessTokenExpiresIn, refresh: jwtRefreshTokenExpiresIn };
const logger = Logger.getLogger({ name: "server" });

const db = PostgresClient.create({ dbHost, dbPort, dbUser, dbName, passDb });
const dataVersionsFacade = new DefaultDataVersionsFacade({
    dataVersionsService: new DefaultDataVersionsService({ dataVersionsModel: new DefaultDataVersionsModel() })
});
const socketSessionsService = new DefaultSocketSessionsService(socketSessionLimits);
const socketSessionsFacade = new DefaultSocketSessionsFacade({ socketSessionsService });
const socketNotificationsPublisher = new PostgresSocketNotifications({
    db, socketSessionsFacade, secret: jwtSecret, onListening: () => socketSessionsService.closeAll()
});
const { TransactionMode, isolationLevel } = pgPromise.txMode;
const SNAPSHOT_MODE = new TransactionMode({ tiLevel: isolationLevel.repeatableRead, readOnly: true });
const readSnapshot = <Result>(callback: (clientTx: ITask<unknown>) => Promise<Result>) => db.tx({ mode: SNAPSHOT_MODE }, callback);
const tx = <Result>(callback: (clientTx: ITask<unknown>) => Result | Promise<Result>) => db.tx(callback);
const usersService = new DefaultUsersService({ usersModel: new DefaultUsersModel(db), entityError: PostgresErrors.users });
const userRolesService = new DefaultUserRolesService({ userRolesModel: new DefaultUserRolesModel(db) });
const userRolesFacade = new DefaultUserRolesFacade({ userRolesService, userRolesMapper: DefaultUserRolesMapper });
const usersFacade = new DefaultUsersFacade<ITask<unknown>>({
    usersService,
    usersMapper: DefaultUsersMapper,
    userRolesFacade,
    dataVersionsFacade,
    socketNotificationsPublisher,
    readSnapshot,
    tx
});
const refreshTokensService = new DefaultRefreshTokensService({
    refreshTokensModel: new DefaultRefreshTokensModel(db),
    entityError: PostgresErrors.refreshTokens
});
const accessTokenProvider = new JwtProvider<AuthAccessTokenPayload, VerifiedAccessToken>({
    secret: jwtSecret,
    expiresIn: jwtAccessTokenExpiresIn
});
const refreshTokenProvider = new JwtProvider<AuthRefreshTokenPayload>({
    secret: refreshJwtSecret,
    expiresIn: jwtRefreshTokenExpiresIn
});
const authFacade = new DefaultAuthFacade({
    usersFacade,
    refreshTokensService,
    accessTokenProvider,
    refreshTokenProvider,
    tx
});
const logsFacade = new DefaultLogsFacade({ logsService: new DefaultLogsService({ logDirectory }), socketSessionsFacade });
const app = createApp({
    logsController: new LogsController({ logsFacade }),
    authController: new AuthController({ authFacade, secure: secureCookies, lifetimes }),
    socketSessionsController: new SocketSessionsController({ socketSessionsFacade }),
    usersController: new UsersController({ usersFacade }),
    accessTokenProvider,
    appOrigin
});

const server = createServer(app);
const socketGateway = new SocketEventsGateway({
    socketSessionsFacade, accessTokenProvider, appOrigin, pingTimeout: socketPingTimeout
});
socketGateway.attach({ server });
server.once("error", (error) => {
    logger.error({ event: serviceStartFailed, message: "API failed to start", context: `Port: ${port}`, error });
    process.exitCode = 1;
});
server.once("listening", () => socketNotificationsPublisher.start());
server.once("close", () => {
    logsFacade.stopWatching();
    void socketNotificationsPublisher.close();
});
server.listen(port);
