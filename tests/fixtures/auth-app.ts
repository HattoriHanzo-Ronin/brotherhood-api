import CvzClanMembersController from "../../src/controllers/cvz-clan-members-controller.js";
import ForumGroupsController from "../../src/controllers/forum-groups-controller.js";
import ForumCategoriesController from "../../src/controllers/forum-categories-controller.js";
import ForumThreadsController from "../../src/controllers/forum-threads-controller.js";
import ForumPostsController from "../../src/controllers/forum-posts-controller.js";
import CvzEventsController from "../../src/controllers/cvz-events-controller.js";
import SquadCatSkinsController from "../../src/controllers/squad-cat-skins-controller.js";
import GiftsController from "../../src/controllers/gifts-controller.js";
import type { SocketNotificationEvent } from "../../src/types/socket-sessions/socket-notifications-publisher.js";
import { SOCKET_DEFAULTS } from "../../src/config/constants.js";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { vi } from "vitest";
import createApp from "../../src/app.js";
import SocketSessionsController from "../../src/controllers/socket-sessions-controller.js";
import DefaultSocketSessionsService from "../../src/services/impl/default-socket-sessions-service.js";
import DefaultSocketSessionsFacade from "../../src/facades/impl/default-socket-sessions-facade.js";
import SocketEventsGateway from "../../src/utils/gateways/impl/socket-events-gateway.js";
import LogsController from "../../src/controllers/logs-controller.js";
import DefaultLogsFacade from "../../src/facades/impl/default-logs-facade.js";
import DefaultLogsService from "../../src/services/impl/default-logs-service.js";
import SquadCatsController from "../../src/controllers/squad-cats-controller.js";
import AuthController from "../../src/controllers/auth-controller.js";
import TownCharactersController from "../../src/controllers/town-characters-controller.js";
import UsersController from "../../src/controllers/users-controller.js";
import DefaultAuthFacade from "../../src/facades/impl/default-auth-facade.js";
import DefaultUserRolesFacade from "../../src/facades/impl/default-user-roles-facade.js";
import DefaultUsersFacade from "../../src/facades/impl/default-users-facade.js";
import DefaultUserRolesMapper from "../../src/mappers/impl/default-user-roles-mapper.js";
import DefaultUsersMapper from "../../src/mappers/impl/default-users-mapper.js";
import type RefreshTokensModel from "../../src/models/refresh-tokens-model.js";
import type UserRolesModel from "../../src/models/user-roles-model.js";
import type UsersModel from "../../src/models/users-model.js";
import DefaultRefreshTokensService from "../../src/services/impl/default-refresh-tokens-service.js";
import DefaultUserRolesService from "../../src/services/impl/default-user-roles-service.js";
import DefaultUsersService from "../../src/services/impl/default-users-service.js";
import type { DeleteUserRolesParams, UserRole, UsersByIdParams } from "../../src/types/user-roles/user-roles-model.js";
import type { UserBasicInfo, UserInsert, DeleteUserParams } from "../../src/types/users/users-model.js";
import ApiError from "../../src/utils/error/api-error.js";
import PostgresErrors from "../../src/utils/error/postgres/postgres-errors.js";
import JwtProvider from "../../src/utils/token-providers/impl/jwt-token-provider.js";
import type { AuthAccessTokenPayload, AuthRefreshTokenPayload, VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";
import type { DeleteRefreshTokenParams, InsertRefreshTokenParams } from "../../src/types/refresh-tokens/refresh-tokens-model.js";

vi.mock("../../src/utils/logger/logger.js", () => ({
    default: { getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) }
}));

const APP_ORIGIN = "https://nft.example";
const TEST_SECRET = "jwt-secret-for-local-automated-tests";
const TEST_REFRESH_SECRET = "refresh-jwt-secret-for-local-automated-tests";
const TOKEN_LIFETIMES = { access: 15 * 60, refresh: 7 * 24 * 60 * 60 };
const MANAGER_ID = "c42784b1-f386-4192-a99f-8fdc906a7095";
const ADMIN_ID = "e37b20c0-9617-49ca-a5aa-1cf45519d9b2";
const SCOPED_ID = "716c819d-5039-4aea-9ca4-c3af284f0b37";
const CVZ_ID = "03f87a37-16f0-4885-8dec-c228416b0e3c";
const PASSWORD = "Password123!";

type TestUser = UserBasicInfo & { password: string };
type TestTransaction = {
    users: Map<string, TestUser>;
    roles: UserRole[];
    sessions: Map<string, string>;
    usersDataVersion: number;
    notifications: SocketNotificationEvent[];
};

function publicUser({ id, username, active, main_account_id, created_at, updated_at }: TestUser, users?: Map<string, TestUser>): UserBasicInfo {
    const secondary = [...(users?.values() ?? [])].find((user) => user.main_account_id === id);
    return { id, username, active, main_account_id, secondary_account_id: secondary?.id ?? null, created_at, updated_at };
}

function storedUser(id: string, user: UserInsert): TestUser {
    const date = new Date();
    return { ...user, main_account_id: user.main_account_id ?? null, secondary_account_id: null, id, created_at: date, updated_at: date };
}

export async function createAuthTestApp(
    socketSessionsService = new DefaultSocketSessionsService({ ...SOCKET_DEFAULTS, reservedConnections: new Map() }),
    pingTimeout: number = SOCKET_DEFAULTS.pingTimeout,
    logDirectory = "logs/main-api",
    townCharactersController = new TownCharactersController({
        townCharactersFacade: {
            addGift: vi.fn(),
            updateGiftPoints: vi.fn(),
            getAll: async () => [],
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn(),
            updateInteraction: vi.fn(),
            getImage: vi.fn(),
            saveImage: vi.fn()
        }
    }),
    giftsController = new GiftsController({ giftsFacade: { getAll: async () => ({ version: "1", data: [] }), create: vi.fn(), update: vi.fn(), delete: vi.fn() } }),
    squadCatsController = new SquadCatsController({
        squadCatsFacade: { getImage: vi.fn(), saveImage: vi.fn(), getAll: async () => [], create: vi.fn(), update: vi.fn(), delete: vi.fn() }
    }),
    squadCatSkinsController = new SquadCatSkinsController({
        squadCatSkinsFacade: { getImage: vi.fn(), saveImage: vi.fn(), getAll: async () => [], create: vi.fn(), update: vi.fn(), delete: vi.fn() }
    }),
    cvzEventsController = new CvzEventsController({ cvzEventsFacade: { getAll: async () => [], create: vi.fn(), update: vi.fn() } }),
    forumControllers = {
        forumGroupsController: new ForumGroupsController({ forumGroupsFacade: { getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() } }),
        forumCategoriesController: new ForumCategoriesController({ forumCategoriesFacade: { getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() } }),
        forumThreadsController: new ForumThreadsController({ forumThreadsFacade: { getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() } }),
        forumPostsController: new ForumPostsController({ forumPostsFacade: { getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), listImages: vi.fn(), getImage: vi.fn(), uploadImage: vi.fn(), deleteImage: vi.fn() } }),
    },
    cvzClanMembersController = new CvzClanMembersController({ cvzClanMembersFacade: { create: vi.fn(), update: vi.fn() } })
) {
    let state: TestTransaction = {
        users: new Map([
            [MANAGER_ID, storedUser(MANAGER_ID, { username: "manager", password: PASSWORD, active: true })],
            [ADMIN_ID, storedUser(ADMIN_ID, { username: "admin", password: PASSWORD, active: true })],
            [SCOPED_ID, storedUser(SCOPED_ID, { username: "scoped", password: PASSWORD, active: true })],
            [CVZ_ID, storedUser(CVZ_ID, { username: "cvz", password: PASSWORD, active: true })]
        ]),
        roles: [
            { user_id: MANAGER_ID, role: "ADMIN", scope: "ADMIN" },
            { user_id: MANAGER_ID, role: "CVZ", scope: null },
            { user_id: ADMIN_ID, role: "ADMIN", scope: "ADMIN" },
            { user_id: SCOPED_ID, role: "ADMIN", scope: "CVZ" },
            { user_id: CVZ_ID, role: "CVZ", scope: null }
        ],
        sessions: new Map(),
        usersDataVersion: 1,
        notifications: []
    };
    let pendingTransaction = Promise.resolve();

    function tx<Result>(callback: (clientTx: TestTransaction) => Result | Promise<Result>): Promise<Result> {
        const transaction = pendingTransaction.then(async () => {
            const clientTx: TestTransaction = {
                users: new Map(state.users),
                roles: [...state.roles],
                sessions: new Map(state.sessions),
                usersDataVersion: state.usersDataVersion,
                notifications: []
            };
            const result = await callback(clientTx);
            state = clientTx;
            for (const event of clientTx.notifications) {
                dispatchNotification(event);
            }

            return result;
        });
        pendingTransaction = transaction.then(() => undefined, () => undefined);
        return transaction;
    }

    const usersModel: UsersModel<TestTransaction> = {
        getAll: vi.fn(async (params) => {
            const { users } = params?.clientTx ?? state;
            return [...users.values()].map((user) => publicUser(user, users));
        }),
        getById: vi.fn(async ({ id, clientTx }) => {
            const { users } = clientTx ?? state;
            const user = users.get(id);
            return user ? publicUser(user, users) : null;
        }),
        authenticate: vi.fn(async ({ username, password }) => {
            const user = [...state.users.values()].find((candidate) => candidate.username === username && candidate.password === password);
            return user ? { id: user.id, username, active: user.active } : null;
        }),
        checkPassword: vi.fn(async ({ id, password }) => state.users.get(id)?.password === password ? { matches: true } : null),
        insert: vi.fn(async ({ clientTx, user }) => {
            const id = randomUUID();
            const created = storedUser(id, user);
            clientTx.users.set(id, created);
            clientTx.usersDataVersion = state.usersDataVersion + 1;
            return publicUser(created, clientTx.users);
        }),
        update: vi.fn(async ({ clientTx, id, data: { username, password, active, main_account_id } }) => {
            const user = clientTx.users.get(id);
            if (!user) {
                return null;
            }

            const updated = {
                ...user,
                username: username ?? user.username,
                password: password ?? user.password,
                active: active ?? user.active,
                main_account_id: main_account_id === undefined ? user.main_account_id : main_account_id
            };
            clientTx.users.set(id, updated);
            clientTx.usersDataVersion = state.usersDataVersion + 1;
            return publicUser(updated, clientTx.users);
        }),
        delete: vi.fn(async ({ clientTx, id }: DeleteUserParams<TestTransaction>) => {
            const target = clientTx ?? state;
            if (!target.users.delete(id)) {
                return null;
            }

            target.roles = target.roles.filter(({ user_id: userId }) => userId !== id);
            for (const [token, userId] of target.sessions) {
                if (userId === id) {
                    target.sessions.delete(token);
                }
            }

            target.usersDataVersion = state.usersDataVersion + 1;
            return { id };
        })
    };
    const userRolesModel: UserRolesModel<TestTransaction> = {
        getByUsers: vi.fn(async ({ usersId, clientTx }: UsersByIdParams<TestTransaction>) => {
            return (clientTx ?? state).roles.filter(({ user_id: userId }) => usersId.includes(userId));
        }),
        insertMany: vi.fn(async ({ clientTx, userRoles }) => {
            clientTx.roles.push(...userRoles);
            clientTx.usersDataVersion = state.usersDataVersion + 1;
            return userRoles;
        }),
        deleteByUser: vi.fn(async ({ clientTx, userId }: DeleteUserRolesParams<TestTransaction>) => {
            clientTx.roles = clientTx.roles.filter(({ user_id }) => user_id !== userId);
            clientTx.usersDataVersion = state.usersDataVersion + 1;
            return null;
        })
    };
    const refreshTokensModel: RefreshTokensModel<TestTransaction> = {
        insert: vi.fn(async ({ refreshToken, clientTx }: InsertRefreshTokenParams<TestTransaction>) => {
            const target = clientTx ?? state;
            const user = target.users.get(refreshToken.user_id);
            if (!user?.active) {
                throw new ApiError(401, "INVALID_TOKEN", "Token no válido");
            }

            target.sessions.set(refreshToken.token, refreshToken.user_id);
            return null;
        }),
        delete: vi.fn(async ({ token, clientTx }: DeleteRefreshTokenParams<TestTransaction>) => {
            const sessions = (clientTx ?? state).sessions;
            const userId = sessions.get(token);
            return sessions.delete(token) && userId !== undefined ? { user_id: userId } : null;
        })
    };

    const usersService = new DefaultUsersService({ usersModel, entityError: PostgresErrors.users });
    const userRolesFacade = new DefaultUserRolesFacade({
        userRolesService: new DefaultUserRolesService({ userRolesModel }),
        userRolesMapper: DefaultUserRolesMapper
    });
    const socketSessionsFacade = new DefaultSocketSessionsFacade({ socketSessionsService });
    let afterUsersVersionRead: (() => Promise<void>) | undefined;
    const usersFacade = new DefaultUsersFacade<TestTransaction>({
        usersService,
        usersMapper: DefaultUsersMapper,
        userRolesFacade,
        socketNotificationsPublisher: {
            async publish({ clientTx, event }) {
                clientTx.notifications.push(event);
            }
        },
        dataVersionsFacade: {
            getById: vi.fn(async ({ id, clientTx }) => {
                if (id !== "users") {
                    throw new Error(`Unknown collection: ${id}`);
                }

                await afterUsersVersionRead?.();
                return { version: String(clientTx.usersDataVersion) };
            }),
            getChanged: async ({ clientTx }) => clientTx.usersDataVersion === state.usersDataVersion
                ? {}
                : { users: String(clientTx.usersDataVersion) }
        },
        readSnapshot: (callback) => callback(state),
        tx
    });
    const accessTokenProvider = new JwtProvider<AuthAccessTokenPayload, VerifiedAccessToken>({
        secret: TEST_SECRET, expiresIn: TOKEN_LIFETIMES.access
    });
    const refreshTokenProvider = new JwtProvider<AuthRefreshTokenPayload>({
        secret: TEST_REFRESH_SECRET, expiresIn: TOKEN_LIFETIMES.refresh
    });
    const authFacade = new DefaultAuthFacade({
        usersFacade,
        refreshTokensService: new DefaultRefreshTokensService({ refreshTokensModel, entityError: PostgresErrors.refreshTokens }),
        accessTokenProvider,
        refreshTokenProvider,
        tx
    });
    const logsFacade = new DefaultLogsFacade({ logsService: new DefaultLogsService({ logDirectory }), socketSessionsFacade });
    const app = createApp({
        cvzClanMembersController,
        ...forumControllers,
        cvzEventsController,
        giftsController,
        squadCatsController,
        squadCatSkinsController,
        logsController: new LogsController({ logsFacade }),
        authController: new AuthController({ authFacade, secure: true, lifetimes: TOKEN_LIFETIMES }),
        usersController: new UsersController({ usersFacade }),
        socketSessionsController: new SocketSessionsController({ socketSessionsFacade }),
        townCharactersController,
        accessTokenProvider,
        appOrigin: APP_ORIGIN
    });
    const server = createServer(app);
    const socketGateway = new SocketEventsGateway({ socketSessionsFacade, accessTokenProvider, appOrigin: APP_ORIGIN, pingTimeout });
    socketGateway.attach({ server });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    if (!address || typeof address === "string") {
        throw new Error("Missing test server address");
    }

    const { port } = address;

    function dispatchNotification(event: SocketNotificationEvent): void {
        socketSessionsFacade.notifyVersions(event);
    }

    function request(path: string, init?: RequestInit): Promise<Response> {
        return fetch(`http://127.0.0.1:${port}${path}`, init);
    }

    function close(): Promise<void> {
        logsFacade.stopWatching();
        socketSessionsService.closeAll();
        socketGateway.close();
        return new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });
    }

    return {
        request, close, dispatchNotification, socketUrl: `ws://127.0.0.1:${port}`, getSessionCount: () => state.sessions.size,
        afterUsersVersionRead: (callback?: () => Promise<void>) => {
            afterUsersVersionRead = callback;
        }
    };
}

function cookies(response: Response): string[] {
    return response.headers.getSetCookie().map((header) => header.split(";", 1)[0]);
}

function json(body: unknown, cookie?: string): Pick<RequestInit, "headers" | "body"> {
    return { headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) };
}

export { APP_ORIGIN, ADMIN_ID, CVZ_ID, SCOPED_ID, PASSWORD, TEST_REFRESH_SECRET, cookies, json };
