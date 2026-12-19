import type { AuthUserParams } from "../types/auth/auth-facade.js";
import type { SocketNotification, SocketSessionConnectionParams, SocketSessionOwnedParams, SocketSessionResponse, SocketSessionSubscribeParams } from "../types/socket-sessions/socket-sessions-service.js";

export default interface SocketSessionsService<Socket> {
    /**
     * Creates a pending session for the authenticated user
     *
     * @param params.authUser Authenticated user
     * @returns Created session
     */
    create(params: AuthUserParams): SocketSessionResponse;

    /**
     * Refreshes an owned session
     *
     * @param params.authUser Authenticated user
     * @param params.id Session identifier
     * @returns Updated session
     */
    refresh(params: SocketSessionOwnedParams): SocketSessionResponse;

    /**
     * Binds a WebSocket to its owned session
     *
     * @param params.authUser Authenticated user
     * @param params.id Session identifier
     * @param params.socket Socket connection
     */
    connect(params: SocketSessionConnectionParams<Socket>): void;

    /**
     * Subscribes the connected session to entities
     *
     * @param params.authUser Authenticated user
     * @param params.id Session identifier
     * @param params.socket Socket connection
     * @param params.entities Requested entities
     */
    subscribe(params: SocketSessionSubscribeParams<Socket>): void;

    /**
     * Removes the session associated with a disconnected WebSocket
     *
     * @param params.authUser Authenticated user
     * @param params.id Session identifier
     * @param params.socket Socket connection
     */
    disconnect(params: SocketSessionConnectionParams<Socket>): void;

    /**
     * Closes an owned session
     *
     * @param params.authUser Authenticated user
     * @param params.id Session identifier
     */
    close(params: SocketSessionOwnedParams): void;

    /**
     * Closes all sessions in this process
     */
    closeAll(): void;

    /**
     * Sends an event to subscribers of its entity
     *
     * @param params.entity Changed entity
     * @param params.version Resource version
     */
    notify(params: SocketNotification): void;
}
