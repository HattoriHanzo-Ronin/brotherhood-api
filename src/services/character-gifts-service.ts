import type { CreateCharacterGiftParams, UpdateCharacterGiftPointsParams, CharacterGift, CharacterGiftsByCharactersParams, SaveCharacterGiftsParams } from "../types/character-gifts/character-gifts-model.js";

export default interface CharacterGiftsService<Transaction> {
    /**
     * Returns gifts for the specified characters
     *
     * @param [params.clientTx] Transaction client for a consistent read
     * @param params.characterIds Character identifiers
     * @returns Character gifts
     */
    getByCharacters(params: CharacterGiftsByCharactersParams<Transaction>): Promise<CharacterGift[]>;

    /**
     * Saves the gifts of a new character
     *
     * @param params.clientTx Transaction client
     * @param params.characterId Character identifier
     * @param params.gifts Gift identifiers and character-specific points
     * @returns Stored gifts
     */
    createMany(params: SaveCharacterGiftsParams<Transaction>): Promise<CharacterGift[]>;

    /**
     * Replaces the gift list of an existing character
     *
     * @param params.clientTx Transaction client
     * @param params.characterId Character identifier
     * @param params.gifts Gift identifiers and character-specific points
     * @returns Stored gifts
     */
    replace(params: SaveCharacterGiftsParams<Transaction>): Promise<CharacterGift[]>;

    /**
     * Updates the points of an existing character and gift relation
     *
     * @param params.clientTx Transaction client
     * @param params.characterId Character identifier
     * @param params.giftId Shared gift identifier
     * @param params.friendship_points Friendship points for this character
     * @returns Updated relation
     */
    updatePoints(params: UpdateCharacterGiftPointsParams<Transaction>): Promise<CharacterGift>;

    /**
     * Creates a character and gift relation without replacing existing points
     *
     * @param params.clientTx Transaction client
     * @param params.characterGift Character identifier, gift identifier and points
     * @returns Created relation
     */
    create(params: CreateCharacterGiftParams<Transaction>): Promise<CharacterGift>;
}
