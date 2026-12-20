import type { CreateCharacterGiftParams, UpdateCharacterGiftPointsParams, CharacterGift, CharacterGiftsByCharactersParams, DeleteMissingCharacterGiftsParams, UpsertCharacterGiftsParams } from "../types/character-gifts/character-gifts-model.js";

export default interface CharacterGiftsModel<Transaction> {
    /**
     * Returns the gifts of the specified characters
     *
     * @param [params.clientTx] Transaction client for a consistent read
     * @param params.characterIds Character identifiers
     * @returns Character gifts
     */
    getByCharacters(params: CharacterGiftsByCharactersParams<Transaction>): Promise<CharacterGift[]>;

    /**
     * Inserts or updates gifts by character and gift
     *
     * @param params.clientTx Transaction client
     * @param params.gifts Gift records
     * @returns Stored gifts
     */
    upsertMany(params: UpsertCharacterGiftsParams<Transaction>): Promise<CharacterGift[]>;

    /**
     * Deletes gifts whose gift identifiers are absent from the submitted list
     *
     * @param params.clientTx Transaction client
     * @param params.characterId Character identifier
     * @param params.giftIds Identifiers of gifts to keep
     */
    deleteMissing(params: DeleteMissingCharacterGiftsParams<Transaction>): Promise<void>;

    /**
     * Updates the points of an existing character and gift relation
     *
     * @param params.clientTx Transaction client
     * @param params.characterId Character identifier
     * @param params.giftId Shared gift identifier
     * @param params.friendship_points Friendship points for this character
     * @returns Updated relation or null when absent
     */
    updatePoints(params: UpdateCharacterGiftPointsParams<Transaction>): Promise<CharacterGift | null>;

    /**
     * Creates a character and gift relation without replacing existing points
     *
     * @param params.clientTx Transaction client
     * @param params.characterGift Character identifier, gift identifier and points
     * @returns Created relation or null when it already exists
     */
    insert(params: CreateCharacterGiftParams<Transaction>): Promise<CharacterGift | null>;
}
