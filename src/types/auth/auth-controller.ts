import type { RequestHandler } from "express";
import type AuthFacade from "../../facades/auth-facade.js";
import type { UserCredentials } from "../users/users-model.js";
import type { AuthSession } from "./auth-facade.js";
import type { TokenLifetimes } from "./session-config.js";

export type AuthControllerDependencies = { authFacade: AuthFacade; secure: boolean; lifetimes: TokenLifetimes };
export type AuthResponse = Pick<AuthSession, "user">;
export type LoginHandler = RequestHandler<Record<string, never>, AuthResponse, UserCredentials>;
export type RefreshHandler = RequestHandler<Record<string, never>, AuthResponse>;
export type LogoutHandler = RequestHandler<Record<string, never>, void>;
