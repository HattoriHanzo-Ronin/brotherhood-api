import type { CharacterGiftResponse } from "../types/character-gifts/character-gifts-model.js";
import type { TownCharacterResponse } from "../types/town-characters/town-characters-facade.js";
import type { CharacterGiftDetails, TownCharacterGiftsMapperParams, TownCharactersMapperParams } from "../types/town-characters/town-characters-mapper.js";

export default interface TownCharactersMapper {
    /**
     * Maps a gift to the response nested under its character
     *
     * @param gift Gift record
     * @returns Gift data
     */
    giftToDomain(gift: CharacterGiftDetails): CharacterGiftResponse;

    /**
     * Maps town characters with gifts and user interaction dates
     *
     * @param params.characters Town character records
     * @param params.gifts Shared gift records
     * @param params.characterGifts Character and gift relations
     * @param params.interactions Authenticated user interaction dates
     * @returns Town characters with nested gifts and interaction dates
     */
    charactersToDomain(params: TownCharactersMapperParams): TownCharacterResponse[];

    /**
     * Combines shared gifts with character-specific friendship points
     *
     * @param params.gifts Shared gift records
     * @param params.characterGifts Character and gift relations
     * @returns Gift details for each relation
     */
    giftsToDomain(params: TownCharacterGiftsMapperParams): CharacterGiftDetails[];
}
