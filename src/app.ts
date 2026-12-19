import express from "express";
import type { Express } from "express";
import Middlewares from "./middlewares/middlewares.js";
import createAuthRouter from "./routes/auth-router.js";
import createLogsRouter from "./routes/logs-router.js";
import createSocketSessionsRouter from "./routes/socket-sessions-router.js";
import createUsersRouter from "./routes/users-router.js";
import type { AppDependencies } from "./types/app/app.js";

export default function createApp({ authController, logsController, socketSessionsController, usersController, accessTokenProvider, appOrigin }: AppDependencies): Express {
    const app = express();
    const { errorHandler, routeNotFound } = Middlewares;
    const requireAuth = Middlewares.requireAuth({ accessTokenProvider });
    const requireSameOrigin = Middlewares.requireSameOrigin(appOrigin);

    app.disable("x-powered-by");

    app.use("/auth", createAuthRouter({ authController, requireAuth, requireSameOrigin }));
    app.use("/logs", createLogsRouter({ logsController, requireAuth }));
    app.use("/socket-sessions", createSocketSessionsRouter({ socketSessionsController, requireAuth, requireSameOrigin }));
    app.use("/users", createUsersRouter({ usersController, requireAuth, requireSameOrigin }));
    app.use(routeNotFound, errorHandler);

    return app;
}
