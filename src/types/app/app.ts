import type AuthController from "../../controllers/auth-controller.js";
import type LogsController from "../../controllers/logs-controller.js";
import type SocketSessionsController from "../../controllers/socket-sessions-controller.js";
import type UsersController from "../../controllers/users-controller.js";
import type TokenProvider from "../../utils/token-providers/token-provider.js";
import type { AuthAccessTokenPayload, VerifiedAccessToken } from "../auth/auth-facade.js";

export type AppDependencies = {
    authController: AuthController;
    logsController: LogsController;
    socketSessionsController: SocketSessionsController;
    usersController: UsersController;
    accessTokenProvider: TokenProvider<AuthAccessTokenPayload, VerifiedAccessToken>;
    appOrigin: string;
};
