import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TEST_ENV = {
    PORT: "3010",
    HOSTDB: "postgres.example",
    PORTDB: "5432",
    USERDB: "postgres",
    DB: "api_nft",
    APP_ORIGIN: "https://nft.example",
    NODE_ENV: "production",
    JWT_ACCESS_TOKEN_EXPIRES_IN: "30min",
    JWT_REFRESH_TOKEN_EXPIRES_IN: "7d",
    LOG_LEVEL: "info",
    IMG_DIR: "/srv/images",
    IMAGE_CONVERTER_URL: "http://image-converter:8001",
    LOG_DIRECTORY: "logs/main-api",
    LOG_RETENTION_WEEKS: "8",
    LOG_CLEANUP_WEEKDAY: "1",
    LOG_CLEANUP_HOUR: "0"
};

beforeEach(() => {
    vi.resetModules();
    for (const name of ["SOCKET_MAX_CONNECTIONS", "SOCKET_MAX_CONNECTIONS_PER_USER", "SOCKET_SESSION_INACTIVITY_TIMEOUT", "SOCKET_RESERVED_CONNECTIONS", "SOCKET_PING_TIMEOUT"]) {
        vi.stubEnv(name, undefined);
    }

    for (const [name, value] of Object.entries(TEST_ENV)) {
        vi.stubEnv(name, value);
    }
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("Environment", () => {
    it("validates the explicit environment and converts JWT durations to seconds", async () => {
        const { default: env } = await import("../../src/config/environment.js");
        expect(env).toEqual({
            port: 3010,
            dbHost: "postgres.example",
            dbPort: 5432,
            dbUser: "postgres",
            dbName: "api_nft",
            appOrigin: "https://nft.example",
            secureCookies: true,
            jwtAccessTokenExpiresIn: 1800,
            jwtRefreshTokenExpiresIn: 604800,
            socketSessionLimits: { maxConnections: 300, maxConnectionsPerUser: 3, inactivityTimeout: 900_000, reservedConnections: new Map() },
            socketPingTimeout: 5_000,
            logLevel: "info",
            imageDirectory: "/srv/images",
            imageConverterOrigin: "http://image-converter:8001",
            logDirectory: "logs/main-api",
            logRetentionWeeks: 8,
            logCleanupWeekday: 1,
            logCleanupHour: 0
        });
        expect(Object.isFrozen(env)).toBe(true);
    });

    it.each(["PORT", "APP_ORIGIN", "HOSTDB", "JWT_REFRESH_TOKEN_EXPIRES_IN", "IMG_DIR", "LOG_DIRECTORY"])("requires %s", async (name) => {
        vi.stubEnv(name, undefined);
        await expect(import("../../src/config/environment.js")).rejects.toThrow(`Missing configuration: ${name}`);
    });

    it.each(["https://nft.example/path", "ftp://nft.example"])("rejects invalid origin %s", async (origin) => {
        vi.stubEnv("APP_ORIGIN", origin);
        await expect(import("../../src/config/environment.js")).rejects.toThrow("APP_ORIGIN");
    });

    it.each(["http://localhost:3010", "http://192.168.1.25:5173"])("accepts explicitly configured HTTP in development at %s", async (origin) => {
        vi.stubEnv("NODE_ENV", "development");
        vi.stubEnv("APP_ORIGIN", origin);
        const { default: env } = await import("../../src/config/environment.js");
        expect(env).toMatchObject({ appOrigin: origin, secureCookies: false });
    });

    it.each(["http://localhost:3010", "http://192.168.1.25:5173"])("rejects HTTP in production at %s", async (origin) => {
        vi.stubEnv("APP_ORIGIN", origin);
        await expect(import("../../src/config/environment.js")).rejects.toThrow("APP_ORIGIN must use HTTPS in production");
    });

    it.each(["900", "0s", "1foo"])("rejects invalid JWT duration %s", async (duration) => {
        vi.stubEnv("JWT_ACCESS_TOKEN_EXPIRES_IN", duration);
        await expect(import("../../src/config/environment.js")).rejects.toThrow("JWT_ACCESS_TOKEN_EXPIRES_IN");
    });

    it("parses explicit socket limits and owner reservations", async () => {
        vi.stubEnv("SOCKET_MAX_CONNECTIONS", "5");
        vi.stubEnv("SOCKET_MAX_CONNECTIONS_PER_USER", "2");
        vi.stubEnv("SOCKET_RESERVED_CONNECTIONS", "user-one:2,user-two:1");
        const { default: env } = await import("../../src/config/environment.js");
        expect(env.socketSessionLimits).toMatchObject({
            maxConnections: 5, maxConnectionsPerUser: 2,
            reservedConnections: new Map([["user-one", 2], ["user-two", 1]])
        });
    });

    it.each([
        ["LOG_LEVEL", "verbose"],
        ["SOCKET_MAX_CONNECTIONS", "0"],
        ["SOCKET_MAX_CONNECTIONS_PER_USER", "0"],
        ["SOCKET_SESSION_INACTIVITY_TIMEOUT", "0"],
        ["SOCKET_PING_TIMEOUT", "30001"],
        ["SOCKET_RESERVED_CONNECTIONS", "test-user:4"],
        ["SOCKET_RESERVED_CONNECTIONS", "test-user:1,test-user:2"],
        ["LOG_RETENTION_WEEKS", "0"],
        ["LOG_CLEANUP_WEEKDAY", "7"],
        ["LOG_CLEANUP_HOUR", "24"]
    ])("rejects invalid %s", async (name, value) => {
        vi.stubEnv(name, value);
        await expect(import("../../src/config/environment.js")).rejects.toThrow(name);
    });
});
