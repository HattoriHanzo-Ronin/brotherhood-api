import ms from "ms";
import type { Environment } from "../types/config/environment.js";
import type { LogLevel } from "../types/logger/logger.js";

const { PORT, LOG_LEVEL, LOG_DIRECTORY, LOG_RETENTION_WEEKS, LOG_CLEANUP_WEEKDAY, LOG_CLEANUP_HOUR, HOSTDB, PORTDB, USERDB, DB, APP_ORIGIN, NODE_ENV, JWT_ACCESS_TOKEN_EXPIRES_IN, JWT_REFRESH_TOKEN_EXPIRES_IN } = process.env;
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
