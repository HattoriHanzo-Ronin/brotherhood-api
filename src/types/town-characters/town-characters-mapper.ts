import type { UserCharacterInteraction } from "../user-character-interactions/user-character-interactions-model.js";
import type { CharacterGift } from "../character-gifts/character-gifts-model.js";
import type { Gift } from "../gifts/gifts-model.js";
import type { TownCharacter } from "./town-characters-model.js";

export type CharacterGiftDetails = CharacterGift & Gift;
export type TownCharacterGiftsMapperParams = { gifts: Gift[]; characterGifts: CharacterGift[] };
export type TownCharactersMapperParams = TownCharacterGiftsMapperParams & { characters: TownCharacter[]; interactions: UserCharacterInteraction[] };
