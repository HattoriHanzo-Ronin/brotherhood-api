import API_ERROR from "../../config/errors.js";
import { SOCKET_ENTITY } from "../../config/constants.js";
import SocketSubscriptionUtils from "../../utils/socket-subscription-utils.js";
import ApiError from "../../utils/error/api-error.js";
import type SocketSessionsFacade from "../socket-sessions-facade.js";
import type { SocketSessionsFacadeDependencies } from "../../types/socket-sessions/default-socket-sessions-facade.js";
import type { SocketSessionsVersionsNotification } from "../../types/socket-sessions/socket-sessions-facade.js";
import type { AuthUserParams } from "../../types/auth/auth-facade.js";
import type { SocketNotification, SocketSessionConnectionParams, SocketSessionOwnedParams, SocketSessionSubscribeParams } from "../../types/socket-sessions/socket-sessions-service.js";

/**
 * Coordinates WebSocket sessions and subscriptions
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSocketSessionsFacade<Socket> implements SocketSessionsFacade<Socket> {
    private readonly socketSessionsService: SocketSessionsFacadeDependencies<Socket>["socketSessionsService"];

    constructor({ socketSessionsService }: SocketSessionsFacadeDependencies<Socket>) {
        this.socketSessionsService = socketSessionsService;
    }

    create(params: AuthUserParams) {
        return this.socketSessionsService.create(params);
    }

    refresh(params: SocketSessionOwnedParams) {
        return this.socketSessionsService.refresh(params);
    }

    connect(params: SocketSessionConnectionParams<Socket>) {
        this.socketSessionsService.connect(params);
    }

    subscribe(params: SocketSessionSubscribeParams<Socket>) {
        const { authUser, entities } = params;
        if (!SocketSubscriptionUtils.canSubscribe({ authUser, entities })) {
            throw new ApiError(403, API_ERROR.aclPermissionDenied, "No tiene permisos para suscribirse a una de las entidades solicitadas");
        }

        this.socketSessionsService.subscribe(params);
    }

    disconnect(params: SocketSessionConnectionParams<Socket>) {
        this.socketSessionsService.disconnect(params);
    }

    close(params: SocketSessionOwnedParams) {
        this.socketSessionsService.close(params);
    }

    notify(params: SocketNotification) {
        this.socketSessionsService.notify(params);
    }

    notifyVersions({ versions }: SocketSessionsVersionsNotification) {
        const { users, gifts } = SOCKET_ENTITY;
        for (const entity of [users, gifts] as const) {
            const version = versions[entity];
            if (version !== undefined) {
                this.notify({ entity, version });
            }
        }
    }
}
