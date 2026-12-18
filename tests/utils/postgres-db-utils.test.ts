import { describe, expect, it } from "vitest";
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
});
