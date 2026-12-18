import type { VerifiedAccessToken } from "../auth/auth-facade.js";

declare global {
    namespace Express {
        interface Request {
            user: VerifiedAccessToken;
        }
    }
}

export {};
