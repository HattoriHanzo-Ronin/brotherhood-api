import { parseCookie } from "cookie";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { AUTH_COOKIE } from "../config/constants.js";
import API_ERROR from "../config/errors.js";
import type { AuthAccessTokenPayload, VerifiedAccessToken } from "../types/auth/auth-facade.js";
import type TokenProvider from "../utils/token-providers/token-provider.js";
import type { Role } from "../types/user-roles/user-roles-model.js";
import LOG_EVENT from "../config/log-events.js";
import Logger from "../utils/logger/logger.js";
import ApiError from "../utils/error/api-error.js";

const {
    routeNotFound: routeNotFoundCode,
    originNotAllowed,
    payloadTooLarge,
    internalError,
    validationFailed,
    authenticationRequired,
    aclPermissionDenied
} = API_ERROR;
const { httpRequestFailed } = LOG_EVENT;

/**
 * Shared HTTP middlewares
 *
 * @author HattoriHanzo-Ronin
 */
export default class Middlewares {
    private static readonly LOGGER = Logger.getLogger(Middlewares);

    /**
     * Responds to an unknown route
     *
     * @param _req Request
     * @param res Response
     */
    static routeNotFound(_req: Request, res: Response): void {
        res.status(404).json({ code: routeNotFoundCode, message: "Page not found" });
    }

    /**
     * Handles HTTP errors and records unexpected failures
     *
     * @param error Error reported by the request
     * @param req HTTP request
     * @param res Response
     * @param next Next error middleware
     */
    static errorHandler(error: unknown, { method, path, user }: Request, res: Response, next: NextFunction): void {
        if (res.headersSent) {
            next(error);
            return;
        }

        if (error instanceof ApiError) {
            const { status, code, message, details } = error;
            if (status >= 500) {
                Middlewares.logRequestFailure({ method, path, user }, error);
            }

            res.status(status).json({ code, message, details });
            return;
        }

        if (typeof error === "object" && error !== null && "type" in error) {
            if (error.type === "entity.parse.failed") {
                res.status(400).json({ code: validationFailed, message: "JSON no válido" });
                return;
            }

            if (error.type === "entity.too.large") {
                res.status(413).json({ code: payloadTooLarge, message: "Payload too large" });
                return;
            }
        }

        Middlewares.logRequestFailure({ method, path, user }, error);
        res.status(500).json({ code: internalError, message: "Error inesperado" });
    }

    /**
     * Authenticates the access token cookie
     *
     * @param params.accessTokenProvider Access token provider
     * @param [params.optional] Allows requests without a valid access token
     * @returns Authentication middleware
     */
    static requireAuth({
        accessTokenProvider, optional = false
    }: {
        accessTokenProvider: TokenProvider<AuthAccessTokenPayload, VerifiedAccessToken>;
        optional?: boolean;
    }): RequestHandler {
        return (req, res, next) => {
            const token = parseCookie(req.headers.cookie ?? "")[AUTH_COOKIE.access];
            if (!token && !optional) {
                throw new ApiError({
                    message: "No hay sesión",
                    status: 401,
                    apiError: authenticationRequired
                });
            }

            if (token) {
                try {
                    req.user = accessTokenProvider.verify({ token });
                } catch (error) {
                    if (!optional || !(error instanceof ApiError && error.code === API_ERROR.invalidToken)) {
                        throw error;
                    }
                }
            }

            res.set("Cache-Control", "no-store");
            next();
        };
    }

    /**
     * Restricts cookie-authenticated mutations to the configured origin
     *
     * @param appOrigin Trusted browser origin
     * @returns Origin validation middleware
     */
    static requireSameOrigin(appOrigin: string): RequestHandler {
        return (req, _res, next) => {
            const origin = req.get("Origin");
            const fetchSite = req.get("Sec-Fetch-Site");
            const originMismatch = origin !== undefined && origin !== appOrigin;
            const fetchSiteMismatch = fetchSite !== undefined && fetchSite !== "same-origin";
            if (originMismatch || fetchSiteMismatch) {
                throw new ApiError(403, originNotAllowed, "Origen no permitido");
            }

            next();
        };
    }

    /**
     * Restricts access to authenticated users with one of the specified roles
     *
     * @param roles Allowed roles
     * @returns Authorization middleware
     */
    static authorizedRoles(roles: Role[]): RequestHandler {
        return ({ user }, _res, next) => {
            if (!user.roles.some((role) => roles.includes(role))) {
                throw new ApiError(403, aclPermissionDenied, "No tiene permisos para realizar esa acción");
            }

            next();
        };
    }

    private static logRequestFailure({ method, path, user }: Pick<Request, "method" | "path" | "user">, error: unknown): void {
        Middlewares.LOGGER.error({
            event: httpRequestFailed,
            message: "API request failed",
            context: `Method: ${method}${user ? `\nUser: ${user.id}` : ""}`,
            httpPath: path,
            error
        });
    }
}
