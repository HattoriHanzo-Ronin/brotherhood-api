import createCvzClanMembersRouter from "./routes/cvz-clan-members-router.js";
import createForumGroupsRouter from "./routes/forum-groups-router.js";
import createForumCategoriesRouter from "./routes/forum-categories-router.js";
import createForumThreadsRouter from "./routes/forum-threads-router.js";
import createForumPostsRouter from "./routes/forum-posts-router.js";
import createSquadCatSkinsRouter from "./routes/squad-cat-skins-router.js";
import createCvzEventsRouter from "./routes/cvz-events-router.js";
import createGiftsRouter from "./routes/gifts-router.js";
import express from "express";
import type { Express } from "express";
import Middlewares from "./middlewares/middlewares.js";
import createAuthRouter from "./routes/auth-router.js";
import createSquadCatsRouter from "./routes/squad-cats-router.js";
import createLogsRouter from "./routes/logs-router.js";
import createSocketSessionsRouter from "./routes/socket-sessions-router.js";
import createTownCharactersRouter from "./routes/town-characters-router.js";
import createUsersRouter from "./routes/users-router.js";
import type { AppDependencies } from "./types/app/app.js";

export default function createApp({
    cvzClanMembersController,
    forumGroupsController, forumCategoriesController, forumThreadsController, forumPostsController,
    cvzEventsController, giftsController, squadCatSkinsController, squadCatsController,
    authController, logsController, socketSessionsController, usersController, townCharactersController,
    accessTokenProvider, appOrigin
}: AppDependencies): Express {
    const app = express();
    const { errorHandler, routeNotFound } = Middlewares;
    const requireAuth = Middlewares.requireAuth({ accessTokenProvider });
    const requireSameOrigin = Middlewares.requireSameOrigin(appOrigin);

    app.disable("x-powered-by");

    app.use("/cvz-clan-members", createCvzClanMembersRouter({ cvzClanMembersController, requireAuth, requireSameOrigin }));
    app.use("/auth", createAuthRouter({ authController, requireAuth, requireSameOrigin }));
    app.use("/squad-cat-skins", createSquadCatSkinsRouter({ squadCatSkinsController, requireAuth, requireSameOrigin }));
    app.use("/squad-cats", createSquadCatsRouter({ squadCatsController, requireAuth, requireSameOrigin }));
    app.use("/cvz-events", createCvzEventsRouter({ cvzEventsController, requireAuth, requireSameOrigin }));
    app.use("/forum-groups", createForumGroupsRouter({ forumGroupsController, requireAuth, requireSameOrigin }));
    app.use("/forum-categories", createForumCategoriesRouter({ forumCategoriesController, requireAuth, requireSameOrigin }));
    app.use("/forum-threads", createForumThreadsRouter({ forumThreadsController, requireAuth, requireSameOrigin }));
    app.use("/forum-posts", createForumPostsRouter({ forumPostsController, requireAuth, requireSameOrigin }));
    app.use("/gifts", createGiftsRouter({ giftsController, requireAuth, requireSameOrigin }));
    app.use("/logs", createLogsRouter({ logsController, requireAuth }));
    app.use("/socket-sessions", createSocketSessionsRouter({ socketSessionsController, requireAuth, requireSameOrigin }));
    app.use("/users", createUsersRouter({ usersController, requireAuth, requireSameOrigin }));
    app.use("/town-characters", createTownCharactersRouter({ townCharactersController, requireAuth, requireSameOrigin }));
    app.use(routeNotFound, errorHandler);

    return app;
}
