import CvzClanMembersController from "./controllers/cvz-clan-members-controller.js";
import DefaultCvzClanMembersModel from "./models/impl/postgres/cvz-clan-members/default-cvz-clan-members-model.js";
import DefaultCvzClanMembersService from "./services/impl/default-cvz-clan-members-service.js";
import DefaultCvzClanMembersFacade from "./facades/impl/default-cvz-clan-members-facade.js";
import DefaultImageConversionService from "./services/impl/default-image-conversion-service.js";
import DefaultForumImagesService from "./services/impl/default-forum-images-service.js";
import ForumGroupsController from "./controllers/forum-groups-controller.js";
import DefaultForumGroupsModel from "./models/impl/postgres/forum-groups/default-forum-groups-model.js";
import DefaultForumGroupsService from "./services/impl/default-forum-groups-service.js";
import DefaultForumGroupsFacade from "./facades/impl/default-forum-groups-facade.js";
import ForumCategoriesController from "./controllers/forum-categories-controller.js";
import DefaultForumCategoriesModel from "./models/impl/postgres/forum-categories/default-forum-categories-model.js";
import DefaultForumCategoriesService from "./services/impl/default-forum-categories-service.js";
import DefaultForumCategoriesFacade from "./facades/impl/default-forum-categories-facade.js";
import ForumThreadsController from "./controllers/forum-threads-controller.js";
import DefaultForumThreadsModel from "./models/impl/postgres/forum-threads/default-forum-threads-model.js";
import DefaultForumThreadsService from "./services/impl/default-forum-threads-service.js";
import DefaultForumThreadsFacade from "./facades/impl/default-forum-threads-facade.js";
import ForumPostsController from "./controllers/forum-posts-controller.js";
import DefaultForumPostsModel from "./models/impl/postgres/forum-posts/default-forum-posts-model.js";
import DefaultForumPostsService from "./services/impl/default-forum-posts-service.js";
import DefaultForumPostsFacade from "./facades/impl/default-forum-posts-facade.js";
import SquadCatSkinsController from "./controllers/squad-cat-skins-controller.js";
import DefaultSquadCatSkinsFacade from "./facades/impl/default-squad-cat-skins-facade.js";
import DefaultSquadCatSkinsModel from "./models/impl/postgres/squad-cat-skins/default-squad-cat-skins-model.js";
import DefaultSquadCatSkinsService from "./services/impl/default-squad-cat-skins-service.js";
import CvzEventsController from "./controllers/cvz-events-controller.js";
import DefaultCvzEventsFacade from "./facades/impl/default-cvz-events-facade.js";
import DefaultCvzEventsService from "./services/impl/default-cvz-events-service.js";
import DefaultCvzEventsModel from "./models/impl/postgres/cvz-events/default-cvz-events-model.js";
import GiftsController from "./controllers/gifts-controller.js";
import DefaultGiftsFacade from "./facades/impl/default-gifts-facade.js";
import DefaultGiftsModel from "./models/impl/postgres/gifts/default-gifts-model.js";
import DefaultGiftsService from "./services/impl/default-gifts-service.js";
import { mkdir } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import pgPromise, { type ITask } from "pg-promise";
import createApp from "./app.js";
import API_ERROR from "./config/errors.js";
import { CHARACTER_IMAGE_MAX_BYTES } from "./config/character-images.js";
import ENV from "./config/environment.js";
import LOG_EVENT from "./config/log-events.js";
import SECRETS from "./config/secrets.js";
import AuthController from "./controllers/auth-controller.js";
import SquadCatsController from "./controllers/squad-cats-controller.js";
import DefaultSquadCatsFacade from "./facades/impl/default-squad-cats-facade.js";
import DefaultSquadCatsMapper from "./mappers/impl/default-squad-cats-mapper.js";
import DefaultSquadCatsModel from "./models/impl/postgres/squad-cats/default-squad-cats-model.js";
import DefaultSquadCatSkillsModel from "./models/impl/postgres/squad-cat-skills/default-squad-cat-skills-model.js";
import DefaultSquadCatsService from "./services/impl/default-squad-cats-service.js";
import DefaultSquadCatSkillsService from "./services/impl/default-squad-cat-skills-service.js";
import LogsController from "./controllers/logs-controller.js";
import TownCharactersController from "./controllers/town-characters-controller.js";
import UsersController from "./controllers/users-controller.js";
import DefaultAuthFacade from "./facades/impl/default-auth-facade.js";
import DefaultLogsFacade from "./facades/impl/default-logs-facade.js";
import DefaultTownCharactersFacade from "./facades/impl/default-town-characters-facade.js";
import DefaultUserRolesFacade from "./facades/impl/default-user-roles-facade.js";
import DefaultUsersFacade from "./facades/impl/default-users-facade.js";
import DefaultTownCharactersMapper from "./mappers/impl/default-town-characters-mapper.js";
import DefaultUserRolesMapper from "./mappers/impl/default-user-roles-mapper.js";
import DefaultUsersMapper from "./mappers/impl/default-users-mapper.js";
import DefaultCharacterGiftsModel from "./models/impl/postgres/character-gifts/default-character-gifts-model.js";
import DefaultDataVersionsModel from "./models/impl/postgres/data-versions/default-data-versions-model.js";
import DefaultDataVersionsService from "./services/impl/default-data-versions-service.js";
import DefaultDataVersionsFacade from "./facades/impl/default-data-versions-facade.js";
import DefaultSocketSessionsService from "./services/impl/default-socket-sessions-service.js";
import DefaultSocketSessionsFacade from "./facades/impl/default-socket-sessions-facade.js";
import SocketSessionsController from "./controllers/socket-sessions-controller.js";
import SocketEventsGateway from "./utils/gateways/impl/socket-events-gateway.js";
import DefaultRefreshTokensModel from "./models/impl/postgres/refresh-tokens/default-refresh-tokens-model.js";
import DefaultTownCharactersModel from "./models/impl/postgres/town-characters/default-town-characters-model.js";
import DefaultUserCharacterInteractionsModel from "./models/impl/postgres/user-character-interactions/default-user-character-interactions-model.js";
import DefaultUsersModel from "./models/impl/postgres/users/default-users-model.js";
import DefaultUserRolesModel from "./models/impl/postgres/user-roles/default-user-roles-model.js";
import DefaultCharacterImagesService from "./services/impl/default-character-images-service.js";
import DefaultCharacterGiftsService from "./services/impl/default-character-gifts-service.js";
import DefaultLogsService from "./services/impl/default-logs-service.js";
import DefaultRefreshTokensService from "./services/impl/default-refresh-tokens-service.js";
import DefaultTownCharactersService from "./services/impl/default-town-characters-service.js";
import DefaultUserCharacterInteractionsService from "./services/impl/default-user-character-interactions-service.js";
import DefaultUserRolesService from "./services/impl/default-user-roles-service.js";
import DefaultUsersService from "./services/impl/default-users-service.js";
import PostgresClient from "./utils/connection/postgres/postgres-client.js";
import PostgresSocketNotifications from "./utils/connection/postgres/postgres-socket-notifications.js";
import PostgresErrors from "./utils/error/postgres/postgres-errors.js";
import FileImageStorage from "./utils/storage/impl/file-image-storage.js";
import Logger from "./utils/logger/logger.js";
import JwtProvider from "./utils/token-providers/impl/jwt-token-provider.js";
import type { AuthAccessTokenPayload, AuthRefreshTokenPayload, VerifiedAccessToken } from "./types/auth/auth-facade.js";

const { serviceStartFailed } = LOG_EVENT;
const { port, dbHost, dbPort, dbUser, dbName, appOrigin, secureCookies, jwtAccessTokenExpiresIn, jwtRefreshTokenExpiresIn, socketSessionLimits, socketPingTimeout, logDirectory, imageDirectory, imageConverterOrigin } = ENV;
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
const cvzEventsFacade = new DefaultCvzEventsFacade({
    cvzEventsService: new DefaultCvzEventsService({ cvzEventsModel: new DefaultCvzEventsModel() }), readSnapshot, tx
});
const giftsService = new DefaultGiftsService({ giftsModel: new DefaultGiftsModel(), entityError: PostgresErrors.gifts });
const giftsFacade = new DefaultGiftsFacade({ giftsService, dataVersionsFacade, socketNotificationsPublisher, readSnapshot, tx });
const townCharactersService = new DefaultTownCharactersService({
    townCharactersModel: new DefaultTownCharactersModel(db),
    entityError: PostgresErrors.townCharacters
});
const characterGiftsService = new DefaultCharacterGiftsService({ characterGiftsModel: new DefaultCharacterGiftsModel(db) });
const userCharacterInteractionsService = new DefaultUserCharacterInteractionsService({
    userCharacterInteractionsModel: new DefaultUserCharacterInteractionsModel(),
    entityError: PostgresErrors.userCharacterInteractions
});
const characterImageConversionService = new DefaultImageConversionService({
    converterOrigin: imageConverterOrigin,
    invalidImageError: { apiError: API_ERROR.characterImageInvalid, message: "No se pudo convertir la imagen" }
});
const characterImagesDirectory = join(imageDirectory, "character-images");
const townCharactersFacade = new DefaultTownCharactersFacade({
    townCharactersService,
    characterGiftsService,
    giftsService,
    characterImagesService: new DefaultCharacterImagesService({
        imageConversionService: characterImageConversionService,
        imageStorage: new FileImageStorage({ imageDirectory: characterImagesDirectory, maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
        notFoundError: { apiError: API_ERROR.townCharacterImageNotFound, message: "El personaje no tiene imagen" }
    }),
    userCharacterInteractionsService,
    townCharactersMapper: DefaultTownCharactersMapper,
    readSnapshot,
    tx
});

const squadCatImagesDirectory = join(imageDirectory, "squad-cat-images");
const squadCatSkinImagesDirectory = join(imageDirectory, "squad-cat-skin-images");
const squadCatSkinImagesService = new DefaultCharacterImagesService({
    imageConversionService: characterImageConversionService,
    imageStorage: new FileImageStorage({ imageDirectory: squadCatSkinImagesDirectory, maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
    notFoundError: { apiError: API_ERROR.squadCatSkinImageNotFound, message: "La skin no tiene imagen" }
});
const squadCatsService = new DefaultSquadCatsService({ squadCatsModel: new DefaultSquadCatsModel(), entityError: PostgresErrors.squadCats });
const squadCatSkinsService = new DefaultSquadCatSkinsService({ squadCatSkinsModel: new DefaultSquadCatSkinsModel(), entityError: PostgresErrors.squadCatSkins });
const squadCatSkinsFacade = new DefaultSquadCatSkinsFacade({
    squadCatsService, squadCatSkinsService, squadCatSkinImagesService, readSnapshot, tx
});
const squadCatsFacade = new DefaultSquadCatsFacade({
    squadCatImagesService: new DefaultCharacterImagesService({
        imageConversionService: characterImageConversionService,
        imageStorage: new FileImageStorage({ imageDirectory: squadCatImagesDirectory, maxBytes: CHARACTER_IMAGE_MAX_BYTES }),
        notFoundError: { apiError: API_ERROR.squadCatImageNotFound, message: "El gato de escuadrón no tiene imagen" }
    }),
    squadCatsService,
    squadCatSkinsService,
    squadCatSkinImagesService,
    squadCatSkillsService: new DefaultSquadCatSkillsService({
        squadCatSkillsModel: new DefaultSquadCatSkillsModel(),
        entityError: PostgresErrors.squadCatSkills
    }),
    squadCatsMapper: DefaultSquadCatsMapper,
    readSnapshot,
    tx
});

const forumGroupsService = new DefaultForumGroupsService({ forumGroupsModel: new DefaultForumGroupsModel(), entityError: PostgresErrors.forumGroups });
const forumCategoriesService = new DefaultForumCategoriesService({ forumCategoriesModel: new DefaultForumCategoriesModel(), entityError: PostgresErrors.forumCategories });
const forumThreadsService = new DefaultForumThreadsService({ forumThreadsModel: new DefaultForumThreadsModel(), entityError: PostgresErrors.forumThreads });
const forumPostsService = new DefaultForumPostsService({ forumPostsModel: new DefaultForumPostsModel(), entityError: PostgresErrors.forumPosts });
const forumImagesDirectory = join(imageDirectory, "forum-images");
const forumImagesService = new DefaultForumImagesService({
    imageDirectory: forumImagesDirectory,
    imageConversionService: new DefaultImageConversionService({
        converterOrigin: imageConverterOrigin,
        invalidImageError: { apiError: API_ERROR.forumImageInvalid, message: "No se pudo convertir la imagen" }
    })
});
const forumGroupsFacade = new DefaultForumGroupsFacade({ forumGroupsService, forumImagesService, forumCategoriesService, forumThreadsService, forumPostsService, readSnapshot, tx });
const forumCategoriesFacade = new DefaultForumCategoriesFacade({ forumCategoriesService, forumThreadsService, forumPostsService, forumImagesService, readSnapshot, tx });
const forumThreadsFacade = new DefaultForumThreadsFacade({ forumThreadsService, forumImagesService, forumCategoriesService, forumPostsService, readSnapshot, tx });
const forumPostsFacade = new DefaultForumPostsFacade({ forumPostsService, forumImagesService, forumThreadsService, readSnapshot, tx });

const logsFacade = new DefaultLogsFacade({ logsService: new DefaultLogsService({ logDirectory }), socketSessionsFacade });
const cvzClanMembersFacade = new DefaultCvzClanMembersFacade({
    cvzClanMembersService: new DefaultCvzClanMembersService({ cvzClanMembersModel: new DefaultCvzClanMembersModel(), entityError: PostgresErrors.cvzClanMembers }),
    dataVersionsFacade, socketNotificationsPublisher, tx
});
const app = createApp({
    cvzClanMembersController: new CvzClanMembersController({ cvzClanMembersFacade }),
    forumGroupsController: new ForumGroupsController({ forumGroupsFacade }),
    forumCategoriesController: new ForumCategoriesController({ forumCategoriesFacade }),
    forumThreadsController: new ForumThreadsController({ forumThreadsFacade }),
    forumPostsController: new ForumPostsController({ forumPostsFacade }),

    cvzEventsController: new CvzEventsController({ cvzEventsFacade }),
    giftsController: new GiftsController({ giftsFacade }),
    squadCatsController: new SquadCatsController({ squadCatsFacade }),
    squadCatSkinsController: new SquadCatSkinsController({ squadCatSkinsFacade }),
    logsController: new LogsController({ logsFacade }),
    authController: new AuthController({ authFacade, secure: secureCookies, lifetimes }),
    socketSessionsController: new SocketSessionsController({ socketSessionsFacade }),
    usersController: new UsersController({ usersFacade }),
    townCharactersController: new TownCharactersController({ townCharactersFacade }),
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
await Promise.all([characterImagesDirectory, squadCatImagesDirectory, squadCatSkinImagesDirectory, forumImagesDirectory].map((directory) => mkdir(directory, { recursive: true })));
server.listen(port);
