import DefaultSquadCatsFacade from "../../src/facades/impl/default-squad-cats-facade.js";
import DefaultSquadCatsMapper from "../../src/mappers/impl/default-squad-cats-mapper.js";
import type { SquadCatsFacadeDependencies } from "../../src/types/squad-cats/default-squad-cats-facade.js";
import type { CharacterImage } from "../../src/types/character-images/character-images-service.js";
import { describe, expect, it, vi } from "vitest";
import DefaultSquadCatSkinsFacade from "../../src/facades/impl/default-squad-cat-skins-facade.js";
import type { SquadCatSkinsFacadeDependencies } from "../../src/types/squad-cat-skins/default-squad-cat-skins-facade.js";

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("../../src/utils/logger/logger.js", () => ({ default: { getLogger: () => ({ error }) } }));

const SKIN = { id: "skin-1", cat_id: "cat-1", name: "Amber", attack_percentage: 12.5 };
const CLIENT_TX = { id: "skin-transaction" };

function createFacade(): { facade: DefaultSquadCatSkinsFacade<typeof CLIENT_TX>; dependencies: SquadCatSkinsFacadeDependencies<typeof CLIENT_TX> } {
    const dependencies: SquadCatSkinsFacadeDependencies<typeof CLIENT_TX> = {
        squadCatSkinsService: {
            getAll: vi.fn(async () => [SKIN]), getByCats: vi.fn(async () => [SKIN]), getById: vi.fn(async () => SKIN),
            create: vi.fn(async () => SKIN), update: vi.fn(async () => SKIN), delete: vi.fn(async () => ({ id: SKIN.id }))
        },
        squadCatsService: {
            getAll: vi.fn(async () => []), getById: vi.fn(async () => ({ id: SKIN.cat_id })),
            create: vi.fn(), update: vi.fn(), delete: vi.fn()
        },
        squadCatSkinImagesService: { get: vi.fn(), save: vi.fn(async () => {}), delete: vi.fn(async () => {}) },
        readSnapshot: vi.fn(async (callback) => callback(CLIENT_TX)), tx: vi.fn(async (callback) => callback(CLIENT_TX))
    };
    return { facade: new DefaultSquadCatSkinsFacade(dependencies), dependencies };
}

function createCatFacade(): { facade: DefaultSquadCatsFacade<typeof CLIENT_TX>; dependencies: SquadCatsFacadeDependencies<typeof CLIENT_TX> } {
    const { dependencies: skins } = createFacade();
    const dependencies: SquadCatsFacadeDependencies<typeof CLIENT_TX> = {
        ...skins,
        squadCatImagesService: { get: vi.fn(), save: vi.fn(async () => {}), delete: vi.fn(async () => {}) },
        squadCatSkillsService: { getByCats: vi.fn(async () => []), createMany: vi.fn(async () => []), replace: vi.fn(async () => []) },
        squadCatsMapper: DefaultSquadCatsMapper
    };
    return { facade: new DefaultSquadCatsFacade(dependencies), dependencies };
}

describe("Squad cat skins facade", () => {
    it("checks and locks the parent before creating a skin in the same transaction", async () => {
        const { facade, dependencies } = createFacade();
        await facade.create({ skin: SKIN });
        expect(dependencies.squadCatsService.getById).toHaveBeenCalledWith({ id: SKIN.cat_id, clientTx: CLIENT_TX, lock: true });
        expect(dependencies.squadCatsService.getById).toHaveBeenCalledBefore(vi.mocked(dependencies.squadCatSkinsService.create));
        const failure = new Error("Missing cat");
        vi.mocked(dependencies.squadCatSkinsService.create).mockClear();
        vi.mocked(dependencies.squadCatsService.getById).mockRejectedValueOnce(failure);
        await expect(facade.create({ skin: SKIN })).rejects.toBe(failure);
        expect(dependencies.squadCatSkinsService.create).not.toHaveBeenCalled();
    });

    it("checks and locks the persisted skin before writing its image using its own id", async () => {
        const { facade, dependencies } = createFacade();
        const image: CharacterImage = { bytes: Buffer.from("validated-webp"), contentType: "image/webp" };
        await facade.saveImage({ id: "requested-skin", ...image });
        expect(dependencies.squadCatSkinsService.getById).toHaveBeenCalledWith({ id: "requested-skin", clientTx: CLIENT_TX, lock: true });
        expect(dependencies.squadCatSkinsService.getById).toHaveBeenCalledBefore(vi.mocked(dependencies.squadCatSkinImagesService.save));
        expect(dependencies.squadCatSkinImagesService.save).toHaveBeenCalledWith({ id: SKIN.id, ...image });
    });

    it("preserves image files if metadata deletion fails", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Database failure");
        vi.mocked(dependencies.squadCatSkinsService.delete).mockRejectedValueOnce(failure);
        await expect(facade.delete({ id: SKIN.id })).rejects.toBe(failure);
        expect(dependencies.squadCatSkinImagesService.delete).not.toHaveBeenCalled();
    });

    it("keeps committed metadata deletion successful and logs an image cleanup failure once", async () => {
        error.mockClear();
        const { facade, dependencies } = createFacade();
        const failure = new Error("Image cleanup failure");
        vi.mocked(dependencies.squadCatSkinImagesService.delete).mockRejectedValueOnce(failure);
        await expect(facade.delete({ id: SKIN.id })).resolves.toEqual({ id: SKIN.id });
        expect(error).toHaveBeenCalledExactlyOnceWith({
            event: "character.image.cleanup.failed", message: "Failed to remove the image of a deleted squad cat skin",
            context: `Skin: ${SKIN.id}`, error: failure
        });
    });
    it("locks the parent before collecting skins and cleans each image after committed deletion", async () => {
        error.mockClear();
        const { facade, dependencies } = createCatFacade();
        const catFailure = new Error("Cat image cleanup failure");
        const skinFailure = new Error("Skin image cleanup failure");
        vi.mocked(dependencies.squadCatsService.delete).mockResolvedValueOnce({ id: SKIN.cat_id });
        vi.mocked(dependencies.squadCatImagesService.delete).mockRejectedValueOnce(catFailure);
        vi.mocked(dependencies.squadCatSkinImagesService.delete).mockRejectedValueOnce(skinFailure);
        await expect(facade.delete({ id: SKIN.cat_id })).resolves.toEqual({ id: SKIN.cat_id });
        expect(dependencies.squadCatsService.getById).toHaveBeenCalledWith({ id: SKIN.cat_id, clientTx: CLIENT_TX, lock: true });
        expect(dependencies.squadCatsService.getById).toHaveBeenCalledBefore(vi.mocked(dependencies.squadCatSkinsService.getByCats));
        expect(dependencies.squadCatsService.delete).toHaveBeenCalledBefore(vi.mocked(dependencies.squadCatSkinImagesService.delete));
        expect(dependencies.squadCatSkinImagesService.delete).toHaveBeenCalledWith({ id: SKIN.id });
        expect(error).toHaveBeenCalledTimes(2);
        expect(error).toHaveBeenNthCalledWith(1, expect.objectContaining({ context: `Squad cat: ${SKIN.cat_id}\nImage: ${SKIN.cat_id}`, error: catFailure }));
        expect(error).toHaveBeenNthCalledWith(2, expect.objectContaining({ context: `Squad cat: ${SKIN.cat_id}\nImage: ${SKIN.id}`, error: skinFailure }));
    });

    it("preserves both image types if deleting their parent fails", async () => {
        const { facade, dependencies } = createCatFacade();
        const failure = new Error("Cat deletion failure");
        vi.mocked(dependencies.squadCatsService.delete).mockRejectedValueOnce(failure);
        await expect(facade.delete({ id: SKIN.cat_id })).rejects.toBe(failure);
        expect(dependencies.squadCatImagesService.delete).not.toHaveBeenCalled();
        expect(dependencies.squadCatSkinImagesService.delete).not.toHaveBeenCalled();
    });

});
