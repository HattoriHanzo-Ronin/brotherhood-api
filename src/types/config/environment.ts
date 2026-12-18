import type { LogLevel } from "../logger/logger.js";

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
    logLevel: LogLevel;
    logDirectory: string;
    logRetentionWeeks: number;
    logCleanupWeekday: number;
    logCleanupHour: number;
}>;
