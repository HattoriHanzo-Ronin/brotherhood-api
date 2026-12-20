import { describe, expect, it, vi } from "vitest";
import DefaultTownCharactersFacade from "../../src/facades/impl/default-town-characters-facade.js";
import DefaultTownCharactersMapper from "../../src/mappers/impl/default-town-characters-mapper.js";
import type { TownCharactersFacadeDependencies } from "../../src/types/town-characters/default-town-characters-facade.js";
import type { VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";

const { error } = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("../../src/utils/logger/logger.js", () => ({ default: { getLogger: () => ({ error }) } }));

const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";
const CLIENT_TX = { id: "character-transaction" };
const USER: VerifiedAccessToken = { id: "admin", roles: ["ADMIN"], iat: 1, exp: 2 };

function createFacade(): { facade: DefaultTownCharactersFacade<typeof CLIENT_TX>; dependencies: TownCharactersFacadeDependencies<typeof CLIENT_TX> } {
    const dependencies: TownCharactersFacadeDependencies<typeof CLIENT_TX> = {
        townCharactersService: {
            getAll: vi.fn(async () => []),
            getById: vi.fn(async () => ({ id: ID })),
            create: vi.fn(async () => ({ id: ID, name: "Ada", event_id: null, event: null })),
            update: vi.fn(async () => ({ id: ID, name: "Ada", event_id: null, event: null })),
            delete: vi.fn(async () => ({ id: ID }))
        },
        giftsService: {
            getAll: vi.fn(async () => []), getByIds: vi.fn(async () => []),
            create: vi.fn(async () => ({ id: ID, name: "Apple", gems: null, gold: null })),
            update: vi.fn(async () => ({ id: ID, name: "Apple", gems: null, gold: null })), delete: vi.fn(async () => ({ id: ID }))
        },
        characterGiftsService: {
            create: vi.fn(async ({ characterGift }) => characterGift),
            updatePoints: vi.fn(async ({ characterId, giftId, friendship_points }) => ({ character_id: characterId, gift_id: giftId, friendship_points })),
            getByCharacters: vi.fn(async () => []), createMany: vi.fn(async () => []), replace: vi.fn(async () => [])
        },
        characterImagesService: {
            get: vi.fn<TownCharactersFacadeDependencies<typeof CLIENT_TX>["characterImagesService"]["get"]>(),
            save: vi.fn(async () => {}), delete: vi.fn(async () => {})
        },
        userCharacterInteractionsService: {
            getByCharacters: vi.fn(async () => []),
            upsert: vi.fn(async ({ characterId, data }) => ({
                character_id: characterId, last_gift_date: data.last_gift_date ?? null, last_talk_date: data.last_talk_date ?? null
            }))
        },
        townCharactersMapper: DefaultTownCharactersMapper,
        tx: vi.fn(async (callback) => callback(CLIENT_TX)),
        readSnapshot: vi.fn(async (callback) => callback(CLIENT_TX))
    };
    return { facade: new DefaultTownCharactersFacade(dependencies), dependencies };
}

describe("Town character image lifecycle", () => {
    it("keeps the database deletion successful when image cleanup fails and logs its cause once", async () => {
        error.mockClear();
        const { facade, dependencies } = createFacade();
        const failure = new Error("Image cleanup failed");
        vi.mocked(dependencies.characterImagesService.delete).mockRejectedValueOnce(failure);
        await expect(facade.delete({ authUser: USER, id: ID })).resolves.toEqual({ id: ID });
        expect(error).toHaveBeenCalledExactlyOnceWith({
            event: "character.image.cleanup.failed", message: "Failed to remove the image of a deleted character",
            context: `Character: ${ID}`, error: failure
        });
    });

    it("preserves the image when the database deletion fails", async () => {
        const { facade, dependencies } = createFacade();
        const failure = new Error("Database deletion failed");
        vi.mocked(dependencies.townCharactersService.delete).mockRejectedValueOnce(failure);
        await expect(facade.delete({ authUser: USER, id: ID })).rejects.toBe(failure);
        expect(dependencies.characterImagesService.delete).not.toHaveBeenCalled();
    });

    it("checks and locks the character before writing image bytes", async () => {
        const { facade, dependencies } = createFacade();
        await facade.saveImage({ id: ID, bytes: Buffer.from("validated-image"), contentType: "image/webp" });
        expect(dependencies.townCharactersService.getById).toHaveBeenCalledWith({ id: ID, clientTx: CLIENT_TX, lock: true });
        expect(dependencies.townCharactersService.getById).toHaveBeenCalledBefore(vi.mocked(dependencies.characterImagesService.save));
        const failure = new Error("Character missing");
        vi.mocked(dependencies.characterImagesService.save).mockClear();
        vi.mocked(dependencies.townCharactersService.getById).mockRejectedValueOnce(failure);
        await expect(facade.saveImage({ id: ID, bytes: Buffer.from("validated-image"), contentType: "image/webp" })).rejects.toBe(failure);
        expect(dependencies.characterImagesService.save).not.toHaveBeenCalled();
    });
});
