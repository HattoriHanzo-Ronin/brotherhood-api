import { describe, expect, it } from "vitest";
import PostgresClient from "../../../../../src/utils/connection/postgres/postgres-client.js";
import CVZ_EVENTS_COLUMNS from "../../../../../src/models/impl/postgres/cvz-events/columns.js";
import SQUAD_CATS_COLUMNS from "../../../../../src/models/impl/postgres/squad-cats/columns.js";
import TOWN_CHARACTERS_COLUMNS from "../../../../../src/models/impl/postgres/town-characters/columns.js";

const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("CVZ event relationship queries and inputs", () => {
    it("omits unset relationships, writes explicit null and returns date-only metadata", () => {
        const { update, insert } = PostgresClient.helpers();
        for (const columns of [TOWN_CHARACTERS_COLUMNS, SQUAD_CATS_COLUMNS]) {
            expect(update({ name: "Renamed" }, columns.update)).not.toContain('"event_id"');
            expect(update({ name: "Renamed", event_id: undefined }, columns.update)).not.toContain('"event_id"');
            expect(update({ event_id: null }, columns.update)).toContain('"event_id"=null');
            expect(update({ event_id: ID }, columns.update)).toContain(ID);
            const data = { name: "Name", rarity: "COMMON", attack: 1, attack_speed: 1, critical_chance: 0, attack_range: 1 };
            expect(insert(data, columns.insert)).toContain('null');
            expect(insert({ ...data, event_id: undefined }, columns.insert)).toContain('null');
            expect(insert({ ...data, event_id: ID }, columns.insert)).toContain(ID);
        }

        expect(TOWN_CHARACTERS_COLUMNS.projection).toContain("town_characters.event_id");
        expect(SQUAD_CATS_COLUMNS.projection).toContain("squad_cats.event_id");
        expect(CVZ_EVENTS_COLUMNS.jsonProjection).toContain("to_char(events.start_date, 'YYYY-MM-DD')");
    });
});
