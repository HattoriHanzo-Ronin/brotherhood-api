import { parseCookie } from "cookie";
import type { CookieOptions, Response } from "express";
import type { AuthControllerDependencies, LoginHandler, LogoutHandler, RefreshHandler } from "../types/auth/auth-controller.js";
import { AUTH_LOGIN_SCHEMA, AUTH_REFRESH_TOKEN_SCHEMA } from "../schemas/auth-schema.js";
import ZodUtils from "../utils/zod-utils.js";
import { AUTH_COOKIE } from "../config/constants.js";
import type { AuthSession } from "../types/auth/auth-facade.js";

const { validateData } = ZodUtils;
const { access, refresh } = AUTH_COOKIE;

/**
 * Authentication controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class AuthController {
    private readonly cookieOptions: CookieOptions;

    constructor(private readonly dependencies: AuthControllerDependencies) {
        this.cookieOptions = { httpOnly: true, secure: dependencies.secure, sameSite: "strict" };
    }

    login: LoginHandler = async (req, res) => {
        const { username, password } = validateData(req.body, AUTH_LOGIN_SCHEMA);
        this.sendSession(res, await this.dependencies.authFacade.login({ username, password }));
    };

    refresh: RefreshHandler = async (req, res) => {
        const refreshToken = this.readRefreshToken(req.headers.cookie);
        this.sendSession(res, await this.dependencies.authFacade.refresh({ refreshToken }));
    };

    logout: LogoutHandler = async (req, res) => {
        const refreshToken = this.readRefreshToken(req.headers.cookie);
        await this.dependencies.authFacade.logout({ refreshToken });
        res.clearCookie(access, { ...this.cookieOptions, path: "/" });
        res.clearCookie(refresh, { ...this.cookieOptions, path: "/auth" });
        res.set("Cache-Control", "no-store").status(204).end();
    };

    private readRefreshToken(cookie: string | undefined): string {
        const { refreshToken } = validateData({ refreshToken: parseCookie(cookie ?? "")[refresh] }, AUTH_REFRESH_TOKEN_SCHEMA);
        return refreshToken;
    }

    private sendSession(res: Response, { user, accessToken, refreshToken }: AuthSession): void {
        const { cookieOptions, dependencies: { lifetimes } } = this;
        res.cookie(access, accessToken, { ...cookieOptions, path: "/", maxAge: lifetimes.access * 1000 });
        res.cookie(refresh, refreshToken, { ...cookieOptions, path: "/auth", maxAge: lifetimes.refresh * 1000 });
        res.set("Cache-Control", "no-store").json({ user });
    }
}
