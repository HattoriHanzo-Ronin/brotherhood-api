import { describe, expect, it } from "vitest";
import USERS_COLUMNS from "../../src/models/impl/postgres/users/columns.js";
import PostgresClient from "../../src/utils/connection/postgres/postgres-client.js";
import PostgresDbUtils from "../../src/utils/postgres-db-utils.js";

describe("PostgresDbUtils", () => {
    it("qualifies database column names instead of mapped property names", () => {
        const columns = PostgresDbUtils.createColumnSet(
            [{ name: "id" }, { name: "created_at", prop: "createdAt" }], "users"
        );
        expect(PostgresDbUtils.columnsWithAlias(columns, "u")).toBe('"u"."id", "u"."created_at"');
    });

    it("preserves table, property mapping and column casts when rendering inserts", () => {
        const columns = PostgresDbUtils.createColumnSet<{ role: string }>(
            [{ name: "role", cast: "user_role_enum" }], "user_roles"
        );
        expect(PostgresClient.helpers().insert({ role: "CVZ" }, columns))
            .toBe('insert into "user_roles"("role") values(\'CVZ\'::user_role_enum)');
    });

    it("leaves unset user fields out of updates and preserves requested false values", () => {
        expect(PostgresClient.helpers().update({ username: undefined, password: undefined, active: false }, USERS_COLUMNS.update))
            .toBe('update "users" set "active"=false');
    });
    it("writes null account links explicitly while skipping an omitted link", () => {
        const { update } = PostgresClient.helpers();
        expect(update({ main_account_id: null }, USERS_COLUMNS.update))
            .toBe('update "users" set "main_account_id"=null');
        expect(update({ username: "Renamed", main_account_id: undefined }, USERS_COLUMNS.update))
            .toBe('update "users" set "username"=\'Renamed\'');
    });

});
