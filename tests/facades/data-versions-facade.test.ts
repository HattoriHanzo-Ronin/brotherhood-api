import { describe, expect, it, vi } from "vitest";
import type DataVersionsFacade from "../../src/facades/data-versions-facade.js";
import DefaultDataVersionsFacade from "../../src/facades/impl/default-data-versions-facade.js";
import type DataVersionsModel from "../../src/models/data-versions-model.js";
import DefaultDataVersionsService from "../../src/services/impl/default-data-versions-service.js";
import type { DataVersion } from "../../src/types/data-versions/data-versions-model.js";

const LARGE_VERSION = "9223372036854775807";
type VersionTransaction = { rows: DataVersion[]; changed: DataVersion[] };

function createFacade(): { facade: DataVersionsFacade<VersionTransaction>; model: DataVersionsModel<VersionTransaction> } {
    const model: DataVersionsModel<VersionTransaction> = {
        async getById({ id, clientTx }) {
            const row = clientTx.rows.find(({ id: resourceId }) => resourceId === id);
            if (!row) {
                throw new Error("Missing version row");
            }

            return { version: row.version };
        },
        async getChanged({ clientTx }) {
            return clientTx.changed;
        }
    };
    const facade = new DefaultDataVersionsFacade({ dataVersionsService: new DefaultDataVersionsService({ dataVersionsModel: model }) });
    return { facade, model };
}

describe("Data versions facade", () => {
    it("preserves large version strings and uses the caller's transaction snapshot", async () => {
        const { facade } = createFacade();
        const first = { rows: [{ id: "users", version: LARGE_VERSION }], changed: [] };
        const second = { rows: [{ id: "users", version: "42" }], changed: [] };
        expect(await facade.getById({ id: "users", clientTx: first })).toEqual({ version: LARGE_VERSION });
        expect(await facade.getById({ id: "users", clientTx: second })).toEqual({ version: "42" });
    });

    it("returns only supported resource changes without converting their versions", async () => {
        const { facade } = createFacade();
        const clientTx = {
            rows: [],
            changed: [
                { id: "users", version: LARGE_VERSION },
                { id: "gifts", version: "42" },
                { id: "town_characters", version: "8" },
                { id: "unrelated", version: "9" }
            ]
        };
        expect(await facade.getChanged({ clientTx })).toEqual({ users: LARGE_VERSION, gifts: "42" });
    });

    it.each([{ changed: [] }, { changed: [{ id: "unrelated", version: "1" }] }])("returns an empty map when no supported version changed: %j", async ({ changed }) => {
        const { facade } = createFacade();
        expect(await facade.getChanged({ clientTx: { rows: [], changed } })).toEqual({});
    });

    it("propagates persistence failures without fabricating a version", async () => {
        const { facade, model } = createFacade();
        const failure = new Error("Version lookup failed");
        const clientTx = { rows: [], changed: [] };
        vi.spyOn(model, "getById").mockRejectedValueOnce(failure);
        vi.spyOn(model, "getChanged").mockRejectedValueOnce(failure);
        await expect(facade.getById({ id: "users", clientTx })).rejects.toBe(failure);
        await expect(facade.getChanged({ clientTx })).rejects.toBe(failure);
    });
});
