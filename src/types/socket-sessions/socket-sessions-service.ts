import type { AuthUserParams } from "../auth/auth-facade.js";
import type { LOG_SERVICE } from "../../config/log-services.js";
import type { SOCKET_ENTITY } from "../../config/constants.js";

export type SocketEntity = typeof SOCKET_ENTITY[keyof typeof SOCKET_ENTITY];
export type DatabaseSocketEntity = Exclude<SocketEntity, typeof SOCKET_ENTITY.logs>;
export type SocketSubscriptionPermissionParams = AuthUserParams & { entities: readonly SocketEntity[] };
export type SocketSessionResponse = { id: string; expiresAt: string };
export type SocketSessionOwnedParams = AuthUserParams & { id: string };
export type SocketSessionSubscribeParams<Socket> = SocketSessionOwnedParams & { socket: Socket; entities: SocketEntity[] };
export type SocketSessionConnectionParams<Socket> = SocketSessionOwnedParams & { socket: Socket };
export type SocketVersionNotification = { entity: DatabaseSocketEntity; version: string };
export type SocketLogsNotification = { entity: typeof SOCKET_ENTITY.logs; service: typeof LOG_SERVICE; version: string };
export type SocketNotification = SocketVersionNotification | SocketLogsNotification;
