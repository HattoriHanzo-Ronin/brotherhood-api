import type CvzClanMembersController from "../../controllers/cvz-clan-members-controller.js";
import type ForumGroupsController from "../../controllers/forum-groups-controller.js";
import type ForumCategoriesController from "../../controllers/forum-categories-controller.js";
import type ForumThreadsController from "../../controllers/forum-threads-controller.js";
import type ForumPostsController from "../../controllers/forum-posts-controller.js";
import type SquadCatSkinsController from "../../controllers/squad-cat-skins-controller.js";
import type CvzEventsController from "../../controllers/cvz-events-controller.js";
import type GiftsController from "../../controllers/gifts-controller.js";
import type AuthController from "../../controllers/auth-controller.js";
import type SquadCatsController from "../../controllers/squad-cats-controller.js";
import type LogsController from "../../controllers/logs-controller.js";
import type SocketSessionsController from "../../controllers/socket-sessions-controller.js";
import type TownCharactersController from "../../controllers/town-characters-controller.js";
import type UsersController from "../../controllers/users-controller.js";
import type TokenProvider from "../../utils/token-providers/token-provider.js";
import type { AuthAccessTokenPayload, VerifiedAccessToken } from "../auth/auth-facade.js";

export type AppDependencies = {
    cvzClanMembersController: CvzClanMembersController;
    forumGroupsController: ForumGroupsController;
    forumCategoriesController: ForumCategoriesController;
    forumThreadsController: ForumThreadsController;
    forumPostsController: ForumPostsController;

    cvzEventsController: CvzEventsController;
    giftsController: GiftsController;
    authController: AuthController;
    squadCatSkinsController: SquadCatSkinsController;
    squadCatsController: SquadCatsController;
    logsController: LogsController;
    socketSessionsController: SocketSessionsController;
    usersController: UsersController;
    townCharactersController: TownCharactersController;
    accessTokenProvider: TokenProvider<AuthAccessTokenPayload, VerifiedAccessToken>;
    appOrigin: string;
};
