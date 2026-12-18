import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthFacade from "../../src/facades/impl/default-auth-facade.js";
import type { AuthFacadeDependencies } from "../../src/types/auth/default-auth-facade.js";
import ApiError from "../../src/utils/error/api-error.js";
import API_ERROR from "../../src/config/errors.js";
import type UsersFacade from "../../src/facades/users-facade.js";
import type { MappedUser } from "../../src/types/users/users-mapper.js";
import type { GetUserParams } from "../../src/types/users/users-facade.js";

const USER: MappedUser = {
    id: "1", username: "admin", active: true, roles: ["ADMIN"], scope: ["ADMIN"],
    created_at: new Date("2026-01-01T00:00:00Z"), updated_at: new Date("2026-01-01T00:00:00Z")
};

const createUsersFacadeMock = () => ({
    getAll: vi.fn<UsersFacade["getAll"]>(),
    getById: vi.fn<(params: GetUserParams) => Promise<MappedUser>>(),
    authenticate: vi.fn<UsersFacade["authenticate"]>(),
    create: vi.fn<UsersFacade["create"]>(),
    update: vi.fn<UsersFacade["update"]>(),
    changePassword: vi.fn<UsersFacade["changePassword"]>(),
    delete: vi.fn<UsersFacade["delete"]>()
});
const createRefreshTokensServiceMock = () => ({
    create: vi.fn<AuthFacadeDependencies<object>["refreshTokensService"]["create"]>(),
    delete: vi.fn<AuthFacadeDependencies<object>["refreshTokensService"]["delete"]>()
});
const createAccessTokenProviderMock = () => ({ create: vi.fn(() => "access-token"), verify: vi.fn() });
const createRefreshTokenProviderMock = () => {
    return {
        create: vi.fn(() => "refresh-token"),
        verify: vi.fn(() => ({ id: "1" }))
    };
};

describe("AuthFacade", () => {
    let usersFacade: ReturnType<typeof createUsersFacadeMock>;
    let refreshTokensService: ReturnType<typeof createRefreshTokensServiceMock>;
    let accessTokenProvider: ReturnType<typeof createAccessTokenProviderMock>;
    let refreshTokenProvider: ReturnType<typeof createRefreshTokenProviderMock>;
    let authFacade: AuthFacade<object>;
    const clientTx = {};
    const commit = vi.fn();
    const tx = async <Result>(callback: (client: object) => Result | Promise<Result>) => {
        const result = await callback(clientTx);
        commit();
        return result;
    };

    beforeEach(() => {
        vi.clearAllMocks();
        usersFacade = createUsersFacadeMock();
        refreshTokensService = createRefreshTokensServiceMock();
        accessTokenProvider = createAccessTokenProviderMock();
        refreshTokenProvider = createRefreshTokenProviderMock();
        authFacade = new AuthFacade({
            usersFacade,
            refreshTokensService,
            accessTokenProvider,
            refreshTokenProvider,
            tx
        });
    });

    describe("login", () => {
        it("should authenticate user and create session", async () => {
            usersFacade.authenticate.mockResolvedValue({
                id: "1",
                username: "admin",
                roles: ["ADMIN"],
                scope: ["ADMIN"]
            });
            const result = await authFacade.login({ username: "admin", password: "password" });
            expect(result).toEqual({
                user: { id: "1", username: "admin", roles: ["ADMIN"], scope: ["ADMIN"] },
                accessToken: "access-token",
                refreshToken: "refresh-token"
            });
            expect(refreshTokensService.create).toHaveBeenCalledWith({ userId: "1", token: "refresh-token" });
            expect(usersFacade.authenticate).toHaveBeenCalledWith({ username: "admin", password: "password" });
            expect(accessTokenProvider.create).toHaveBeenCalledWith({
                payload: { id: "1", roles: ["ADMIN"], scope: ["ADMIN"] }
            });
            expect(refreshTokenProvider.create).toHaveBeenCalledWith({ payload: { id: "1", jti: expect.any(String) } });
        });
    });

    it("propagates an unexpected authentication failure", async () => {
        usersFacade.authenticate.mockRejectedValue(new Error("failed"));
        await expect(authFacade.login({ username: "admin", password: "password" })).rejects.toThrow("failed");
    });

    describe("refresh", () => {
        it("should refresh an existing session", async () => {
            usersFacade.getById.mockResolvedValue(USER);
            refreshTokensService.delete.mockResolvedValue({ user_id: "1" });
            const result = await authFacade.refresh({ refreshToken: "previous-token" });
            expect(result).toEqual({
                user: { ...USER },
                accessToken: "access-token",
                refreshToken: "refresh-token"
            });
            expect(refreshTokensService.create).toHaveBeenCalledWith({
                clientTx,
                userId: "1",
                token: "refresh-token"
            });
            expect(refreshTokensService.delete).toHaveBeenCalledWith({ clientTx, token: "previous-token" });
            expect(refreshTokensService.create).toHaveBeenCalledBefore(refreshTokensService.delete);
            expect(refreshTokensService.delete).toHaveBeenCalledBefore(commit);
            expect(usersFacade.getById).toHaveBeenCalledWith({ id: "1" });
            expect(refreshTokenProvider.verify).toHaveBeenCalledBefore(usersFacade.getById);
            expect(accessTokenProvider.create).toHaveBeenCalledWith({
                payload: { id: "1", active: USER.active, created_at: USER.created_at, updated_at: USER.updated_at, roles: ["ADMIN"], scope: ["ADMIN"] }
            });
        });

        it.each([API_ERROR.userNotFound, API_ERROR.aclPermissionDenied])(
            "maps lookup error %s to an invalid token",
            async (code) => {
                usersFacade.getById.mockRejectedValue(new ApiError({ message: "User lookup failed", apiError: code }));
                await expect(authFacade.refresh({ refreshToken: "previous-token" })).rejects.toMatchObject({
                    status: 401,
                    code: API_ERROR.invalidToken
                });
                expect(refreshTokensService.create).not.toHaveBeenCalled();
                expect(refreshTokensService.delete).not.toHaveBeenCalled();
                expect(commit).not.toHaveBeenCalled();
            }
        );

        it("aborts renewal when another request has already deleted the previous token", async () => {
            usersFacade.getById.mockResolvedValue(USER);
            refreshTokensService.delete.mockResolvedValue(null);
            await expect(authFacade.refresh({ refreshToken: "previous-token" })).rejects.toMatchObject({
                status: 401,
                code: API_ERROR.invalidToken
            });
            expect(commit).not.toHaveBeenCalled();
        });

        it.each([API_ERROR.refreshTokenUserNotFound, API_ERROR.internalError])(
            "maps rotation error %s to an invalid token",
            async (code) => {
                usersFacade.getById.mockResolvedValue(USER);
                refreshTokensService.create.mockRejectedValue(
                    new ApiError({
                        message: "El usuario no existe",
                        status: 404,
                        apiError: code
                    })
                );
                await expect(authFacade.refresh({ refreshToken: "previous-token" })).rejects.toMatchObject({
                    status: 401,
                    code: API_ERROR.invalidToken
                });
                expect(refreshTokensService.delete).not.toHaveBeenCalled();
                expect(commit).not.toHaveBeenCalled();
            }
        );

        it("deletes a stored invalid refresh token before returning the validation error", async () => {
            const error = new ApiError({ message: "Token no válido", status: 401, apiError: API_ERROR.invalidToken });
            refreshTokensService.delete.mockResolvedValue({ user_id: "1" });
            refreshTokenProvider.verify.mockImplementationOnce(() => {
                throw error;
            });
            await expect(authFacade.refresh({ refreshToken: "refresh-token" })).rejects.toMatchObject({
                status: 401,
                code: API_ERROR.invalidToken
            });
            expect(usersFacade.getById).not.toHaveBeenCalled();
            expect(refreshTokensService.create).not.toHaveBeenCalled();
            expect(refreshTokensService.delete).toHaveBeenCalledExactlyOnceWith({ token: "refresh-token" });
            expect(commit).not.toHaveBeenCalled();
        });

        it("aborts the transaction when inserting the replacement fails", async () => {
            usersFacade.getById.mockResolvedValue(USER);
            refreshTokensService.create.mockRejectedValue(new Error("Database error"));
            await expect(authFacade.refresh({ refreshToken: "refresh-token" })).rejects.toThrow("Database error");
            expect(refreshTokensService.delete).not.toHaveBeenCalled();
            expect(commit).not.toHaveBeenCalled();
        });

        it("propagates an unexpected user lookup failure", async () => {
            const error = new Error("Database error");
            usersFacade.getById.mockRejectedValue(error);
            await expect(authFacade.refresh({ refreshToken: "refresh-token" })).rejects.toBe(error);
            expect(refreshTokensService.create).not.toHaveBeenCalled();
            expect(refreshTokensService.delete).not.toHaveBeenCalled();
            expect(commit).not.toHaveBeenCalled();
        });
    });

    describe("logout", () => {
        it("should revoke an existing session", async () => {
            refreshTokensService.delete.mockResolvedValue({ user_id: "1" });
            await expect(authFacade.logout({ refreshToken: "refresh-token" })).resolves.toBeNull();
            expect(refreshTokensService.delete).toHaveBeenCalledWith({ token: "refresh-token" });
        });

        it("allows logout when the refresh token was already missing", async () => {
            refreshTokensService.delete.mockResolvedValue(null);
            await expect(authFacade.logout({ refreshToken: "refresh-token" })).resolves.toBeNull();
            expect(refreshTokensService.delete).toHaveBeenCalledWith({ token: "refresh-token" });
        });
    });
});
