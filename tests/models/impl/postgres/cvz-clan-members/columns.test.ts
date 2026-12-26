import { describe, expect, it } from "vitest";
import PostgresClient from "../../../../../src/utils/connection/postgres/postgres-client.js";
import CVZ_CLAN_MEMBERS_COLUMNS from "../../../../../src/models/impl/postgres/cvz-clan-members/columns.js";

const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("Clan membership SQL columns", () => {
    it("keeps database-managed dates out of writes and preserves zero and false updates", () => {
        const { insert, update } = PostgresClient.helpers();
        const { insert: insertColumns, update: updateColumns } = CVZ_CLAN_MEMBERS_COLUMNS;
        const creation = insert({ user_id: ID, experience_contributed: "9223372036854775807", max_wave: 0, max_power: "0", is_officer: false }, insertColumns);
        expect(creation).toContain('"cvz_clan_members"');
        expect(creation).toContain("9223372036854775807");
        expect(creation).not.toContain('"last_updated"');
        expect(creation).not.toContain('"last_officer_date"');
        const changes = update({ max_wave: 0, is_officer: false, max_power: undefined }, updateColumns);
        expect(changes).toContain('"max_wave"=0');
        expect(changes).toContain('"is_officer"=false');
        expect(changes).not.toContain('"max_power"');
        expect(changes).not.toContain('"last_updated"');
    });
});
