import { randomUUID } from "node:crypto";
import { WebSocket } from "ws";
import SocketSubscriptionUtils from "../../utils/socket-subscription-utils.js";
import API_ERROR from "../../config/errors.js";
import LOG_EVENT from "../../config/log-events.js";
import Logger from "../../utils/logger/logger.js";
import ApiError from "../../utils/error/api-error.js";
import type SocketSessionsService from "../socket-sessions-service.js";
import type { AuthUserParams } from "../../types/auth/auth-facade.js";
import type { SocketSession, SocketSessionLimits } from "../../types/socket-sessions/default-socket-sessions-service.js";
import type { SocketNotification, SocketSessionConnectionParams, SocketSessionOwnedParams, SocketSessionResponse, SocketSessionSubscribeParams } from "../../types/socket-sessions/socket-sessions-service.js";

const { aclPermissionDenied, socketSessionInvalid, socketConnectionLimitReached, socketConnectionCapacityReached, socketSessionNotFound } = API_ERROR;

/**
 * Manages authenticated WebSocket sessions
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSocketSessionsService implements SocketSessionsService<WebSocket> {
    private static readonly LOGGER = Logger.getLogger(DefaultSocketSessionsService);
    private static readonly SUBSCRIPTION_TIMEOUT = 30_000;
    private readonly sessions = new Map<string, SocketSession<WebSocket>>();
    private readonly sessionsByOwner = new Map<string, number>();
    private closingSockets = 0;

    constructor(private readonly limits: SocketSessionLimits) {}

    create({ authUser }: AuthUserParams) {
        const { id: ownerId, exp } = authUser;
        const ownerCount = this.sessionsByOwner.get(ownerId) ?? 0;
        this.checkCapacity(ownerId, ownerCount);
        const id = randomUUID();
        const accessExpiresAt = exp * 1000;
        const expiresAt = Math.min(accessExpiresAt, Date.now() + DefaultSocketSessionsService.SUBSCRIPTION_TIMEOUT);
        const session = { id, ownerId, accessExpiresAt, expiresAt, timeout: this.scheduleExpiry(id, expiresAt), entities: [] };
        this.sessions.set(id, session);
        this.sessionsByOwner.set(ownerId, ownerCount + 1);
        return this.toResponse(session);
    }

    refresh(params: SocketSessionOwnedParams) {
        const session = this.getOwned(params);
        if (!session.entities.length) {
            return this.toResponse(session);
        }

        if (!SocketSubscriptionUtils.canSubscribe({ authUser: params.authUser, entities: session.entities })) {
            this.remove(session.id);
            throw new ApiError(403, aclPermissionDenied, "No tiene permisos para mantener la suscripción");
        }

        session.accessExpiresAt = params.authUser.exp * 1000;
        this.touch(session);
        return this.toResponse(session);
    }

    connect({ id, authUser, socket }: SocketSessionConnectionParams<WebSocket>) {
        const session = this.getOwned({ id, authUser });
        if (session.socket) {
            throw new ApiError(409, socketSessionInvalid, "La sesión de notificaciones ya está conectada");
        }

        session.socket = socket;
    }

    subscribe({ id, authUser, socket, entities }: SocketSessionSubscribeParams<WebSocket>) {
        const session = this.getOwned({ id, authUser });
        if (session.socket !== socket) {
            throw new ApiError(401, socketSessionInvalid, "La conexión de notificaciones no es válida");
        }

        session.entities = entities;
        session.accessExpiresAt = authUser.exp * 1000;
        this.touch(session);
    }

    disconnect({ id, authUser, socket }: SocketSessionConnectionParams<WebSocket>) {
        const session = this.sessions.get(id);
        if (session?.ownerId === authUser.id && session.socket === socket) {
            this.remove(id);
        }
    }

    close(params: SocketSessionOwnedParams) {
        const { id } = this.getOwned(params);
        this.remove(id);
    }

    closeAll() {
        for (const id of this.sessions.keys()) {
            this.remove(id);
        }
    }

    notify(params: SocketNotification) {
        const { entity } = params;
        const { ownerId, ...payload } = "ownerId" in params ? params : { ...params, ownerId: undefined };
        const message = JSON.stringify(payload);
        for (const session of this.sessions.values()) {
            const { id, socket, entities, ownerId: subscriberId, expiresAt } = session;
            if (socket?.readyState !== WebSocket.OPEN || expiresAt <= Date.now() ||
                !entities.includes(entity) || (ownerId !== undefined && ownerId !== subscriberId)) {
                continue;
            }

            try {
                socket.send(message, (error) => {
                    if (error) {
                        this.notificationFailed(id, error);
                        return;
                    }

                    if (this.sessions.get(id) === session && session.expiresAt > Date.now()) {
                        this.touch(session);
                    }
                });
            } catch (error) {
                this.notificationFailed(id, error);
            }
        }
    }

    private checkCapacity(ownerId: string, ownerCount: number): void {
        const { maxConnections, maxConnectionsPerUser, reservedConnections } = this.limits;
        if (ownerCount >= maxConnectionsPerUser) {
            throw new ApiError(429, socketConnectionLimitReached, "Has alcanzado el límite de sesiones de notificaciones");
        }

        let used = this.sessions.size + this.closingSockets;
        for (const [reservedOwnerId, reserved] of reservedConnections) {
            const current = this.sessionsByOwner.get(reservedOwnerId) ?? 0;
            const requested = reservedOwnerId === ownerId ? 1 : 0;
            used += Math.max(0, reserved - current - requested);
        }

        if (used >= maxConnections) {
            throw new ApiError(429, socketConnectionCapacityReached, "Se alcanzó el máximo global de sesiones de notificaciones");
        }
    }

    private getOwned({ id, authUser }: SocketSessionOwnedParams): SocketSession<WebSocket> {
        const session = this.sessions.get(id);
        if (session?.ownerId !== authUser.id || session.expiresAt <= Date.now()) {
            throw new ApiError(404, socketSessionNotFound, "La sesión de notificaciones no existe");
        }

        return session;
    }

    private touch(session: SocketSession<WebSocket>): void {
        const expiresAt = Math.min(session.accessExpiresAt, Date.now() + this.limits.inactivityTimeout);
        if (expiresAt === session.expiresAt) {
            return;
        }

        clearTimeout(session.timeout);
        session.expiresAt = expiresAt;
        session.timeout = this.scheduleExpiry(session.id, expiresAt);
    }

    private scheduleExpiry(id: string, expiresAt: number): NodeJS.Timeout {
        const delay = Math.min(Math.max(0, expiresAt - Date.now()), 2_147_483_647);
        return setTimeout(() => {
            const session = this.sessions.get(id);
            if (session && session.expiresAt > Date.now()) {
                session.timeout = this.scheduleExpiry(id, session.expiresAt);
                return;
            }

            this.remove(id);
        }, delay).unref();
    }

    private toResponse({ id, expiresAt }: SocketSession<WebSocket>): SocketSessionResponse {
        return { id, expiresAt: new Date(expiresAt).toISOString() };
    }

    private notificationFailed(id: string, error: unknown): void {
        if (!this.sessions.has(id)) {
            return;
        }

        DefaultSocketSessionsService.LOGGER.error({
            event: LOG_EVENT.socketFailure,
            message: "Socket notification failed",
            context: `Session: ${id}`,
            error
        });
        this.remove(id);
    }

    private remove(id: string): void {
        const session = this.sessions.get(id);
        if (!session) {
            return;
        }

        this.sessions.delete(id);
        clearTimeout(session.timeout);
        const { socket, ownerId } = session;
        if (!socket || socket.readyState === WebSocket.CLOSED) {
            this.releaseCapacity(ownerId);
            return;
        }

        this.closingSockets++;
        socket.once("close", () => {
            this.closingSockets--;
            this.releaseCapacity(ownerId);
        });
        socket.close();
    }

    private releaseCapacity(ownerId: string): void {
        const ownerCount = (this.sessionsByOwner.get(ownerId) ?? 1) - 1;
        if (ownerCount === 0) {
            this.sessionsByOwner.delete(ownerId);
            return;
        }

        this.sessionsByOwner.set(ownerId, ownerCount);
    }
}
