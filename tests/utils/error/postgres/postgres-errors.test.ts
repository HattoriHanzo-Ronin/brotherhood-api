import { DatabaseError } from "pg-protocol";
import { describe, expect, it } from "vitest";
import ApiError from "../../../../src/utils/error/api-error.js";
import PostgresErrors from "../../../../src/utils/error/postgres/postgres-errors.js";

describe("PostgreSQL user account errors", () => {
    it.each([
        { code: "23503", constraint: "users_main_account_id_fkey", status: 404, apiError: "USER_MAIN_ACCOUNT_NOT_FOUND" },
        { code: "23505", constraint: "users_main_account_id_key", status: 409, apiError: "USER_ACCOUNT_LINK_CONFLICT" },
        { code: "23505", constraint: "users_username_key", status: 409, apiError: "USER_USERNAME_ALREADY_EXISTS" }
    ])("maps $constraint and preserves its diagnostic cause", ({ code, constraint, status, apiError }) => {
        const cause = Object.assign(new DatabaseError("Constraint failure", 0, "error"), { code, constraint });
        expect(() => PostgresErrors.users(cause)).toThrow(ApiError);
        try {
            PostgresErrors.users(cause);
        } catch (error) {
            expect(error).toMatchObject({ status, code: apiError, cause });
        }
    });
});
