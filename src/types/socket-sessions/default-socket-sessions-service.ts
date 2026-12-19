import type { SocketEntity } from "./socket-sessions-service.js";

export type SocketSessionLimits = {
    maxConnections: number;
    maxConnectionsPerUser: number;
    inactivityTimeout: number;
    reservedConnections: ReadonlyMap<string, number>;
};

export type SocketSession<Socket> = {
    id: string;
    ownerId: string;
    expiresAt: number;
    accessExpiresAt: number;
    timeout: NodeJS.Timeout;
    socket?: Socket;
    entities: SocketEntity[];
};
