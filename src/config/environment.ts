import ms from "ms";
import { SOCKET_DEFAULTS } from "./constants.js";
import type { SocketSessionLimits } from "../types/socket-sessions/default-socket-sessions-service.js";
import type { Environment } from "../types/config/environment.js";
import type { LogLevel } from "../types/logger/logger.js";

const {
    PORT, HOSTDB, PORTDB, USERDB, DB, APP_ORIGIN, NODE_ENV, JWT_ACCESS_TOKEN_EXPIRES_IN, JWT_REFRESH_TOKEN_EXPIRES_IN,
    SOCKET_MAX_CONNECTIONS, SOCKET_MAX_CONNECTIONS_PER_USER, SOCKET_SESSION_INACTIVITY_TIMEOUT, SOCKET_PING_TIMEOUT,
    SOCKET_RESERVED_CONNECTIONS, IMG_DIR, IMAGE_CONVERTER_URL, LOG_LEVEL, LOG_DIRECTORY, LOG_RETENTION_WEEKS, LOG_CLEANUP_WEEKDAY, LOG_CLEANUP_HOUR
} = process.env;
const ORIGIN = parseOrigin(required("APP_ORIGIN", APP_ORIGIN));

const ENV: Environment = Object.freeze({
    port: parseInteger("PORT", PORT, 1, 65535),
    dbHost: required("HOSTDB", HOSTDB),
    dbPort: parseInteger("PORTDB", PORTDB, 1, 65535),
    dbUser: required("USERDB", USERDB),
    dbName: required("DB", DB),
    appOrigin: ORIGIN.origin,
    secureCookies: ORIGIN.protocol === "https:",
    jwtAccessTokenExpiresIn: parseDuration("JWT_ACCESS_TOKEN_EXPIRES_IN", JWT_ACCESS_TOKEN_EXPIRES_IN),
    jwtRefreshTokenExpiresIn: parseDuration("JWT_REFRESH_TOKEN_EXPIRES_IN", JWT_REFRESH_TOKEN_EXPIRES_IN),
    socketSessionLimits: parseSocketSessionLimits(),
    socketPingTimeout: parseInteger("SOCKET_PING_TIMEOUT", SOCKET_PING_TIMEOUT ?? String(SOCKET_DEFAULTS.pingTimeout), 1, 30_000),
    imageDirectory: required("IMG_DIR", IMG_DIR),
    imageConverterOrigin: parseConverterOrigin(IMAGE_CONVERTER_URL ?? "http://127.0.0.1:8001"),
    logLevel: parseLogLevel(LOG_LEVEL),
    logDirectory: required("LOG_DIRECTORY", LOG_DIRECTORY),
    logRetentionWeeks: parseInteger("LOG_RETENTION_WEEKS", LOG_RETENTION_WEEKS, 1, Number.MAX_SAFE_INTEGER),
    logCleanupWeekday: parseInteger("LOG_CLEANUP_WEEKDAY", LOG_CLEANUP_WEEKDAY, 0, 6),
    logCleanupHour: parseInteger("LOG_CLEANUP_HOUR", LOG_CLEANUP_HOUR, 0, 23)
});

function required(name: string, value: string | undefined): string {
    const normalized = value?.trim();
    if (!normalized) {
        throw new Error(`Missing configuration: ${name}`);
    }

    return normalized;
}

function parseInteger(name: string, source: string | undefined, min: number, max: number): number {
    const value = required(name, source);
    const number = Number(value);
    if (!/^\d+$/.test(value) || number < min || number > max) {
        throw new Error(`${name} must be an integer between ${min} and ${max}`);
    }

    return number;
}

function parseSocketSessionLimits(): SocketSessionLimits {
    const { maxConnections, maxConnectionsPerUser, inactivityTimeout } = SOCKET_DEFAULTS;
    const total = parseInteger("SOCKET_MAX_CONNECTIONS", SOCKET_MAX_CONNECTIONS ?? String(maxConnections), 1, Number.MAX_SAFE_INTEGER);
    const perUser = parseInteger("SOCKET_MAX_CONNECTIONS_PER_USER", SOCKET_MAX_CONNECTIONS_PER_USER ?? String(maxConnectionsPerUser), 1, Number.MAX_SAFE_INTEGER);
    const idle = parseInteger("SOCKET_SESSION_INACTIVITY_TIMEOUT", SOCKET_SESSION_INACTIVITY_TIMEOUT ?? String(inactivityTimeout), 1, 2_147_483_647);
    const reservedConnections = new Map<string, number>();
    const reservations = SOCKET_RESERVED_CONNECTIONS?.trim();
    if (reservations) {
        let reservedTotal = 0;
        for (const entry of reservations.split(",")) {
            const [ownerId, rawCount, extra] = entry.trim().split(":");
            if (!ownerId || /\s/.test(ownerId) || extra !== undefined || reservedConnections.has(ownerId)) {
                throw new Error("SOCKET_RESERVED_CONNECTIONS must contain unique user-id:count entries");
            }

            const count = parseInteger("SOCKET_RESERVED_CONNECTIONS", rawCount, 1, perUser);
            reservedTotal += count;
            if (reservedTotal > total) {
                throw new Error("SOCKET_RESERVED_CONNECTIONS exceeds SOCKET_MAX_CONNECTIONS");
            }

            reservedConnections.set(ownerId, count);
        }
    }

    return Object.freeze({ maxConnections: total, maxConnectionsPerUser: perUser, inactivityTimeout: idle, reservedConnections });
}

function parseLogLevel(source: string | undefined): LogLevel {
    const level = required("LOG_LEVEL", source);
    if (level !== "debug" && level !== "info" && level !== "warn" && level !== "error") {
        throw new Error("LOG_LEVEL must be debug, info, warn or error");
    }

    return level;
}

function parseOrigin(value: string): URL {
    const origin = URL.parse(value);
    if (!origin || origin.href !== `${origin.origin}/`) {
        throw new Error("APP_ORIGIN must be an origin without credentials, path, query or fragment");
    }

    if (origin.protocol !== "http:" && origin.protocol !== "https:") {
        throw new Error("APP_ORIGIN must use HTTP or HTTPS");
    }

    if (NODE_ENV === "production" && origin.protocol !== "https:") {
        throw new Error("APP_ORIGIN must use HTTPS in production");
    }

    return origin;
}

function parseConverterOrigin(value: string): string {
    const url = URL.parse(value.trim());
    if (!url || (url.protocol !== "http:" && url.protocol !== "https:") || url.href !== `${url.origin}/`) {
        throw new Error("IMAGE_CONVERTER_URL must be an HTTP or HTTPS origin");
    }

    return url.origin;
}

function parseDuration(name: string, source: string | undefined): number {
    const duration = required(name, source).toLowerCase();
    const milliseconds = isJwtDuration(duration) ? ms(duration) : undefined;
    if (milliseconds === undefined || milliseconds < 1000 || !Number.isFinite(new Date(Date.now() + milliseconds).getTime())) {
        throw new Error(`${name} must be a duration of at least one second with a unit, such as 15min or 7d`);
    }

    return Math.floor(milliseconds / 1000);
}

function isJwtDuration(value: string): value is ms.StringValue {
    return /^\d+(?:\.\d+)? ?(?:milliseconds?|msecs?|ms|seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d|weeks?|w|years?|yrs?|y)$/.test(value);
}

export default ENV;
