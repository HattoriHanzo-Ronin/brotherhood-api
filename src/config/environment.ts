import type { Environment } from "../types/config/environment.js";
import type { LogLevel } from "../types/logger/logger.js";

const { PORT, LOG_LEVEL, LOG_DIRECTORY, LOG_RETENTION_WEEKS, LOG_CLEANUP_WEEKDAY, LOG_CLEANUP_HOUR, HOSTDB, PORTDB, USERDB, DB } = process.env;

const ENV: Environment = Object.freeze({
    port: parseInteger("PORT", PORT, 1, 65535),
    dbHost: required("HOSTDB", HOSTDB),
    dbPort: parseInteger("PORTDB", PORTDB, 1, 65535),
    dbUser: required("USERDB", USERDB),
    dbName: required("DB", DB),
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

export default ENV;
