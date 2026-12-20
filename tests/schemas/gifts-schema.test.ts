import { describe, expect, it } from "vitest";
import GiftsSchema from "../../src/schemas/gifts-schema.js";

describe("GiftsSchema", () => {
    it("defaults missing creation costs and preserves explicit zero values", () => {
        expect(GiftsSchema.getCreateSchema().parse({ name: " Apple ", gems: 0 }))
            .toEqual({ name: "Apple", gems: 0, gold: null });
    });

    it("preserves partial updates and allows clearing costs explicitly", () => {
        expect(GiftsSchema.getUpdateSchema().parse({ name: "Pear" })).toEqual({ name: "Pear" });
        expect(GiftsSchema.getUpdateSchema().parse({ gems: null })).toEqual({ gems: null });
    });

    it.each([{}, { name: " " }, { gold: 1.5 }, { friendship_points: 30 }, { name: null }])("rejects invalid updates %j", (data) => {
        expect(GiftsSchema.getUpdateSchema().safeParse(data).success).toBe(false);
    });
});
