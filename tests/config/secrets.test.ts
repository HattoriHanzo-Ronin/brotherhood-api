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
    it("requires a password file for PostgreSQL", async () => {
        vi.stubEnv("PASSDB_FILE", undefined);
        const { default: secrets } = await import("../../src/config/secrets.js");
        expect(() => secrets.passDb).toThrow("Missing configuration: PASSDB_FILE");
    });
});
