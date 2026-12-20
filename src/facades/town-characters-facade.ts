import type { CharacterGiftResponse } from "../types/character-gifts/character-gifts-model.js";
import type { CharacterImage, SaveCharacterImageParams } from "../types/character-images/character-images-service.js";
import type { AddTownCharacterGiftParams, UpdateTownCharacterGiftParams, CreateTownCharacterFacadeParams, DeleteTownCharacterFacadeParams, GetTownCharactersParams, TownCharactersResponse, TownCharacterWithGifts, UpdateTownCharacterFacadeParams } from "../types/town-characters/town-characters-facade.js";
import type { TownCharacterId } from "../types/town-characters/town-characters-model.js";

export default interface TownCharactersFacade {
    /**
     * Returns town characters with their gifts
     *
     * @param [params.authUser] Authenticated user if available
     * @returns Town characters with gifts
     */
    getAll(params: GetTownCharactersParams): Promise<TownCharactersResponse>;

    /**
     * Creates a town character
     *
     * @param params.authUser Authenticated user
     * @param params.character Character data
     * @returns Created town character
     */
    create(params: CreateTownCharacterFacadeParams): Promise<TownCharacterWithGifts>;

    /**
     * Updates a town character
     *
     * @param params.authUser Authenticated user
     * @param params.id Character identifier
     * @param params.data Character data
     * @returns Updated town character
     */
    update(params: UpdateTownCharacterFacadeParams): Promise<TownCharacterWithGifts>;

    /**
     * Returns the image of an existing character
     *
     * @param params.id Character identifier
     * @returns Stored image
     */
    getImage(params: TownCharacterId): Promise<CharacterImage>;

    /**
     * Uploads or replaces the image of an existing character
     *
     * @param params.id Character identifier
     * @param params.bytes Image bytes
     * @param params.contentType Image media type
     */
    saveImage(params: SaveCharacterImageParams): Promise<void>;

    /**
     * Deletes a town character
     *
     * @param params.authUser Authenticated user
     * @param params.id Character identifier
     * @returns Deleted character identifier
     */
    delete(params: DeleteTownCharacterFacadeParams): Promise<TownCharacterId>;

    /**
     * Corrects friendship points for an existing gift relation
     *
     * @param params.authUser Authenticated user
     * @param params.id Character identifier
     * @param params.giftId Gift identifier
     * @param params.friendship_points Corrected points
     * @returns Gift with updated character-specific points
     */
    updateGiftPoints(params: UpdateTownCharacterGiftParams): Promise<CharacterGiftResponse>;

    /**
     * Adds a shared gift to an existing character
     *
     * @param params.authUser Authenticated user
     * @param params.id Character identifier
     * @param params.gift Shared gift identifier and character-specific points
     * @returns Newly associated gift
     */
    addGift(params: AddTownCharacterGiftParams): Promise<CharacterGiftResponse>;
}
