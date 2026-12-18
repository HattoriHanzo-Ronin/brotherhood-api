import { readFileSync } from "node:fs";
import type { Secret } from "../types/config/secrets.js";

const SECRET_CACHE: Partial<Record<keyof Secret, string>> = {};
const SECRETS: Secret = Object.freeze({
    get passDb() {
        return getSecret("passDb", "PASSDB_FILE");
    },
    get jwtSecret() {
        return getSecret("jwtSecret", "JWT_SECRET_FILE", 32);
    },
    get refreshJwtSecret() {
        return getSecret("refreshJwtSecret", "REFRESH_JWT_SECRET_FILE", 32);
    }
});

function getSecret(key: keyof Secret, variable: string, minBytes = 1): string {
    const cached = SECRET_CACHE[key];
    if (cached !== undefined) {
        return cached;
    }

    const secretFile = process.env[variable]?.trim();
    if (!secretFile) {
        throw new Error(`Missing configuration: ${variable}`);
    }

    const secret = readFileSync(secretFile, "utf8").trim();
    if (Buffer.byteLength(secret, "utf8") < minBytes) {
        throw new Error(`The secret in ${variable} must be at least ${minBytes} bytes`);
    }

    SECRET_CACHE[key] = secret;
    return secret;
}

export default SECRETS;
