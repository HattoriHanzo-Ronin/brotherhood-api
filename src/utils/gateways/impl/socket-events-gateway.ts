import type { Server } from "node:http";
import { parseCookie } from "cookie";
import { WebSocketServer, WebSocket } from "ws";
import { AUTH_COOKIE } from "../../../config/constants.js";
import API_ERROR from "../../../config/errors.js";
import LOG_EVENT from "../../../config/log-events.js";
import SocketSubscriptionSchema from "../../../schemas/socket-sessions-schema.js";
import type { SocketEventsGatewayDependencies, SocketServerParams } from "../../../types/utils/socket-events-gateway.js";
import type { SocketSessionConnectionParams } from "../../../types/socket-sessions/socket-sessions-service.js";
import ApiError from "../../error/api-error.js";
import Logger from "../../logger/logger.js";
import ZodUtils from "../../zod-utils.js";
import type SocketGateway from "../socket-gateway.js";

const { authenticationRequired, validationFailed, internalError } = API_ERROR;

/**
 * Authenticates WebSocket upgrades and binds them to socket sessions
 *
 * @author HattoriHanzo-Ronin
 */
export default class SocketEventsGateway implements SocketGateway<Server> {
    private static readonly LOGGER = Logger.getLogger(SocketEventsGateway);
    private static readonly HEARTBEAT_INTERVAL = 30_000;
    private readonly webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 4096 });

    constructor(private readonly dependencies: SocketEventsGatewayDependencies) {}

    attach({ server }: SocketServerParams) {
        const { appOrigin, accessTokenProvider } = this.dependencies;
        server.on("upgrade", (request, socket, head) => {
            const url = URL.parse(request.url ?? "/", "http://localhost");
            const id = url?.pathname.match(/^\/events\/([^/]+)$/)?.[1];
            if (!id) {
                socket.end("HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                return;
            }

            if (request.headers.origin !== appOrigin) {
                socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                return;
            }

            try {
                const token = parseCookie(request.headers.cookie ?? "")[AUTH_COOKIE.access];
                if (!token) {
                    throw new ApiError(401, authenticationRequired, "No hay sesión");
                }

                const authUser = accessTokenProvider.verify({ token });
                this.webSocketServer.handleUpgrade(request, socket, head, (webSocket) => {
                    this.watchMessages({ id, authUser, socket: webSocket });
                });
            } catch (error) {
                if (error instanceof ApiError && error.status < 500) {
                    socket.end("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
                    return;
                }

                this.logFailure(id, error);
                socket.destroy();
            }
        });
    }

    close() {
        for (const socket of this.webSocketServer.clients) {
            socket.terminate();
        }

        this.webSocketServer.close();
    }

    private watchMessages(params: SocketSessionConnectionParams<WebSocket>): void {
        const { id, socket } = params;
        const { socketSessionsFacade } = this.dependencies;
        socket.once("close", () => socketSessionsFacade.disconnect(params));
        socket.on("error", (error: NodeJS.ErrnoException) => {
            if (!error.code?.startsWith("WS_ERR_") && error.code !== "ECONNRESET") {
                this.logFailure(id, error);
            }
        });

        try {
            socketSessionsFacade.connect(params);
        } catch (error) {
            this.rejectSubscription(params, error);
            return;
        }

        this.startHeartbeat(socket);
        socket.once("message", (data, isBinary) => {
            try {
                const message = SocketEventsGateway.parseMessage(data.toString(), isBinary);
                const { entities } = ZodUtils.validateData(message, SocketSubscriptionSchema);
                const subscribed = [...new Set(entities)];
                socketSessionsFacade.subscribe({ ...params, entities: subscribed });
                socket.send(JSON.stringify({ subscribed }));
            } catch (error) {
                this.rejectSubscription(params, error);
            }
        });
    }

    private startHeartbeat(socket: WebSocket): void {
        let timeout: NodeJS.Timeout | undefined;
        const interval = setInterval(() => {
            if (socket.readyState !== WebSocket.OPEN || timeout) {
                return;
            }

            timeout = setTimeout(() => socket.terminate(), this.dependencies.pingTimeout).unref();
            socket.ping();
        }, SocketEventsGateway.HEARTBEAT_INTERVAL).unref();
        socket.on("pong", () => {
            clearTimeout(timeout);
            timeout = undefined;
        });
        socket.once("close", () => {
            clearInterval(interval);
            clearTimeout(timeout);
        });
    }

    private static parseMessage(data: string, isBinary: boolean): unknown {
        if (!isBinary) {
            try {
                const parsed: unknown = JSON.parse(data);
                return parsed;
            } catch {}
        }

        throw new ApiError(400, validationFailed, "Suscripción no válida");
    }

    private rejectSubscription({ id, socket }: SocketSessionConnectionParams<WebSocket>, error: unknown): void {
        const clientError = error instanceof ApiError && error.status < 500;
        if (!clientError) {
            this.logFailure(id, error);
        }

        if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
                code: clientError ? error.code : internalError,
                message: clientError ? error.message : "Error inesperado"
            }));
            socket.close(clientError ? 1008 : 1011);
        }
    }

    private logFailure(id: string, error: unknown): void {
        SocketEventsGateway.LOGGER.error({
            event: LOG_EVENT.socketFailure,
            message: "Socket connection failed",
            context: `Session: ${id}`,
            error
        });
    }
}
