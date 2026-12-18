import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("node:fs", () => ({ readFileSync: vi.fn() }));

beforeEach(() => {
    vi.resetModules();
    vi.mocked(readFileSync).mockReset();
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("Secrets", () => {
    it("loads the two JWT secrets from different files and caches them", async () => {
        vi.stubEnv("JWT_SECRET_FILE", "/test/access");
        vi.stubEnv("REFRESH_JWT_SECRET_FILE", "/test/refresh");
        const access = "access-jwt-test-secret-with-at-least-32-bytes";
        const refresh = "refresh-jwt-test-secret-with-at-least-32-bytes";
        vi.mocked(readFileSync).mockReturnValueOnce(`${access}\n`).mockReturnValueOnce(`${refresh}\n`);

        const { default: secrets } = await import("../../src/config/secrets.js");
        expect(secrets.jwtSecret).toBe(access);
        expect(secrets.refreshJwtSecret).toBe(refresh);
        expect(secrets.jwtSecret).toBe(access);
        expect(readFileSync).toHaveBeenNthCalledWith(1, "/test/access", "utf8");
        expect(readFileSync).toHaveBeenNthCalledWith(2, "/test/refresh", "utf8");
        expect(readFileSync).toHaveBeenCalledTimes(2);
    });

    it.each([
        { variable: "JWT_SECRET_FILE", key: "jwtSecret" },
        { variable: "REFRESH_JWT_SECRET_FILE", key: "refreshJwtSecret" }
    ] as const)("requires $variable and rejects signing secrets shorter than 32 bytes", async ({ variable, key }) => {
        vi.stubEnv(variable, undefined);
        const { default: secrets } = await import("../../src/config/secrets.js");
        expect(() => secrets[key]).toThrow(`Missing configuration: ${variable}`);
        vi.stubEnv(variable, "/test/secret");
        vi.mocked(readFileSync).mockReturnValueOnce("short");
        expect(() => secrets[key]).toThrow(`The secret in ${variable} must be at least 32 bytes`);
    });

    it("requires a password file for PostgreSQL", async () => {
        vi.stubEnv("PASSDB_FILE", undefined);
        const { default: secrets } = await import("../../src/config/secrets.js");
        expect(() => secrets.passDb).toThrow("Missing configuration: PASSDB_FILE");
    });
});
