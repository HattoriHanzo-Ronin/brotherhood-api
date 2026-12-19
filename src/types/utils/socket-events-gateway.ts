import type { Server } from "node:http";
import type { WebSocket } from "ws";
import type SocketSessionsFacade from "../../facades/socket-sessions-facade.js";
import type TokenProvider from "../../utils/token-providers/token-provider.js";
import type { AuthAccessTokenPayload, VerifiedAccessToken } from "../auth/auth-facade.js";

export type SocketEventsGatewayDependencies = {
    socketSessionsFacade: SocketSessionsFacade<WebSocket>;
    accessTokenProvider: TokenProvider<AuthAccessTokenPayload, VerifiedAccessToken>;
    appOrigin: string;
    pingTimeout: number;
};

export type SocketServerParams = { server: Server };
