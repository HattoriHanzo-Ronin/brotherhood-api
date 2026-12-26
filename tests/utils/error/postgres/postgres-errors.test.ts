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

describe("PostgreSQL event association errors", () => {
    it("translates missing event constraints and preserves their diagnostic causes", () => {
        for (const [translate, constraint] of [
            [PostgresErrors.townCharacters, "town_characters_event_id_fkey"],
            [PostgresErrors.squadCats, "squad_cats_event_id_fkey"]
        ] as const) {
            const error = Object.assign(new DatabaseError("Missing event", 0, "error"), { code: "23503", constraint });
            expect(() => translate(error)).toThrow(expect.objectContaining({ status: 404, code: "EVENT_NOT_FOUND", cause: error }));
        }
    });
});

describe("PostgreSQL forum errors", () => {
    it.each([
        { translate: PostgresErrors.forumGroups, code: "23505", constraint: "forum_groups_name_key", status: 409, apiError: "FORUM_GROUP_NAME_ALREADY_EXISTS" },
        { translate: PostgresErrors.forumCategories, code: "23505", constraint: "forum_categories_group_id_name_key", status: 409, apiError: "FORUM_CATEGORY_NAME_ALREADY_EXISTS" },
        { translate: PostgresErrors.forumCategories, code: "23503", constraint: "forum_categories_group_id_fkey", status: 404, apiError: "FORUM_GROUP_NOT_FOUND" },
        { translate: PostgresErrors.forumThreads, code: "23503", constraint: "forum_threads_category_id_fkey", status: 404, apiError: "FORUM_CATEGORY_NOT_FOUND" },
        { translate: PostgresErrors.forumPosts, code: "23503", constraint: "forum_posts_thread_id_fkey", status: 404, apiError: "FORUM_THREAD_NOT_FOUND" },
        { translate: PostgresErrors.forumPosts, code: "23503", constraint: "forum_posts_user_id_fkey", status: 401, apiError: "AUTHENTICATION_REQUIRED" },
        { translate: PostgresErrors.forumPosts, code: "23505", constraint: "forum_posts_thread_id_initial_idx", status: 409, apiError: "FORUM_INITIAL_POST_ALREADY_EXISTS" }
    ])("translates $constraint and retains the original diagnostic cause", ({ translate, code, constraint, status, apiError }) => {
        const cause = Object.assign(new DatabaseError("Forum constraint", 0, "error"), { code, constraint });
        expect(() => translate(cause)).toThrow(expect.objectContaining({ status, code: apiError, cause }));
    });

    it("leaves unrelated database failures available to the central error handler", () => {
        const unrelated = Object.assign(new DatabaseError("Unexpected database failure", 0, "error"), { code: "42703", constraint: "unrelated" });
        for (const translate of [PostgresErrors.forumGroups, PostgresErrors.forumCategories, PostgresErrors.forumThreads, PostgresErrors.forumPosts]) {
            expect(() => translate(unrelated)).not.toThrow();
            expect(() => translate(new Error("Unexpected failure"))).not.toThrow();
        }
    });
});
