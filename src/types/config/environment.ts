import type { LogLevel } from "../logger/logger.js";
import type { SocketSessionLimits } from "../socket-sessions/default-socket-sessions-service.js";

export type Environment = Readonly<{
    port: number;
    dbHost: string;
    dbPort: number;
    dbUser: string;
    dbName: string;
    appOrigin: string;
    secureCookies: boolean;
    jwtAccessTokenExpiresIn: number;
    jwtRefreshTokenExpiresIn: number;
    socketSessionLimits: SocketSessionLimits;
    socketPingTimeout: number;
    imageDirectory: string;
    imageConverterOrigin: string;
    logLevel: LogLevel;
    logDirectory: string;
    logRetentionWeeks: number;
    logCleanupWeekday: number;
    logCleanupHour: number;
}>;
