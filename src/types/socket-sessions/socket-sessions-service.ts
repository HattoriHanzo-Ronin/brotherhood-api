import type { AuthUserParams } from "../auth/auth-facade.js";
import type { SOCKET_ENTITY } from "../../config/constants.js";

export type SocketEntity = typeof SOCKET_ENTITY[keyof typeof SOCKET_ENTITY];
export type DatabaseSocketEntity = SocketEntity;
export type SocketSubscriptionPermissionParams = AuthUserParams & { entities: readonly SocketEntity[] };
export type SocketSessionResponse = { id: string; expiresAt: string };
export type SocketSessionOwnedParams = AuthUserParams & { id: string };
export type SocketSessionSubscribeParams<Socket> = SocketSessionOwnedParams & { socket: Socket; entities: SocketEntity[] };
export type SocketSessionConnectionParams<Socket> = SocketSessionOwnedParams & { socket: Socket };
export type SocketVersionNotification = { entity: DatabaseSocketEntity; version: string };
export type SocketNotification = SocketVersionNotification;
