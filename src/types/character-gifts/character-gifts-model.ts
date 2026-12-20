import type { Gift } from "../gifts/gifts-model.js";
import type { TownCharacter, TownCharactersByIdParams } from "../town-characters/town-characters-model.js";

export type CharacterGift = { character_id: TownCharacter["id"]; gift_id: Gift["id"]; friendship_points: number };
export type CharacterGiftData = Omit<CharacterGift, "character_id">;
export type CharacterGiftResponse = Gift & Pick<CharacterGift, "friendship_points">;
export type CharacterGiftsByCharactersParams<Transaction> = TownCharactersByIdParams & { clientTx?: Transaction };
export type CharacterGiftInsert = CharacterGift;
export type SaveCharacterGiftsParams<Transaction> = {
    clientTx: Transaction;
    characterId: TownCharacter["id"];
    gifts: Omit<CharacterGift, "character_id">[];
};
export type UpsertCharacterGiftsParams<Transaction> = { clientTx: Transaction; gifts: CharacterGift[] };
export type DeleteMissingCharacterGiftsParams<Transaction> = {
    clientTx: Transaction;
    characterId: TownCharacter["id"];
    giftIds: Gift["id"][];
};
export type UpdateCharacterGiftPointsParams<Transaction> = {
    clientTx: Transaction; characterId: string; giftId: string; friendship_points: number;
};
export type CreateCharacterGiftParams<Transaction> = { clientTx: Transaction; characterGift: CharacterGift };
