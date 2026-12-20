import { describe, expect, it } from "vitest";
import PostgresClient from "../../../../../src/utils/connection/postgres/postgres-client.js";
import GIFTS_COLUMNS from "../../../../../src/models/impl/postgres/gifts/columns.js";

describe("Shared gift columns", () => {
    it("stores shared names and costs independently of characters and points", () => {
        expect(PostgresClient.helpers().insert({ name: "Apple", gems: 0, gold: null }, GIFTS_COLUMNS.insert))
            .toBe('insert into "gifts"("name","gems","gold") values(\'Apple\',0,null)');
    });
});
