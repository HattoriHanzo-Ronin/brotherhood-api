import type { MappedUserIdentity } from "../users/users-mapper.js";

export type AuthAccessTokenPayload = Pick<MappedUserIdentity, "id" | "roles" | "scope">;
export type VerifiedAccessToken = AuthAccessTokenPayload & { iat: number; exp: number };
export type AuthUserParams = { authUser: VerifiedAccessToken };
