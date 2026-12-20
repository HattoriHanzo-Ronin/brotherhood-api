import { describe, expect, it } from "vitest";
import TownCharactersSchema from "../../src/schemas/town-characters-schema.js";
import SquadCatsSchema from "../../src/schemas/squad-cats-schema.js";

const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("CVZ event association inputs", () => {
    it("allows resource-owned association, explicit removal and unrelated partial edits", () => {
        for (const schema of [TownCharactersSchema.getUpdateSchema(), SquadCatsSchema.getUpdateSchema()]) {
            expect(schema.parse({ event_id: ID })).toEqual({ event_id: ID });
            expect(schema.parse({ event_id: null })).toEqual({ event_id: null });
            expect(schema.parse({ name: "Name" })).not.toHaveProperty("event_id");
            expect(schema.safeParse({ event_id: "invalid" }).success).toBe(false);
        }
    });
});
