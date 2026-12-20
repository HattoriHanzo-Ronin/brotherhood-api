import { describe, expect, it } from "vitest";
import PostgresClient from "../../../../../src/utils/connection/postgres/postgres-client.js";
import CHARACTER_GIFTS_COLUMNS from "../../../../../src/models/impl/postgres/character-gifts/columns.js";

const CHARACTER_ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";
const GIFT_ID = "29ad105b-a382-4bbb-ac3e-860f78474042";

describe("Character gift columns", () => {
    it("stores only both identifiers and friendship points in the relation", () => {
        expect(PostgresClient.helpers().insert({ character_id: CHARACTER_ID, gift_id: GIFT_ID, friendship_points: 60 }, CHARACTER_GIFTS_COLUMNS.insert))
            .toBe(`insert into "character_gifts"("character_id","gift_id","friendship_points") values('${CHARACTER_ID}','${GIFT_ID}',60)`);
    });
});
