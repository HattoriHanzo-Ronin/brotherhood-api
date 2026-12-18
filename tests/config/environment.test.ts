import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TEST_ENV = {
    PORT: "3010",
    LOG_LEVEL: "info",
    LOG_DIRECTORY: "logs/main-api",
    LOG_RETENTION_WEEKS: "8",
    LOG_CLEANUP_WEEKDAY: "1",
    LOG_CLEANUP_HOUR: "0"
};

beforeEach(() => {
    vi.resetModules();
    for (const [name, value] of Object.entries(TEST_ENV)) {
        vi.stubEnv(name, value);
    }
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("Environment", () => {
    it("validates the explicit environment", async () => {
        const { default: env } = await import("../../src/config/environment.js");
        expect(env).toEqual({
            port: 3010,
            logLevel: "info",
            logDirectory: "logs/main-api",
            logRetentionWeeks: 8,
            logCleanupWeekday: 1,
            logCleanupHour: 0
        });
        expect(Object.isFrozen(env)).toBe(true);
    });

    it.each(["PORT", "LOG_DIRECTORY"])("requires %s", async (name) => {
        vi.stubEnv(name, undefined);
        await expect(import("../../src/config/environment.js")).rejects.toThrow(`Missing configuration: ${name}`);
    });

    it.each([
        ["LOG_LEVEL", "verbose"],
        ["LOG_RETENTION_WEEKS", "0"],
        ["LOG_CLEANUP_WEEKDAY", "7"],
        ["LOG_CLEANUP_HOUR", "24"]
    ])("rejects invalid %s", async (name, value) => {
        vi.stubEnv(name, value);
        await expect(import("../../src/config/environment.js")).rejects.toThrow(name);
    });
});
