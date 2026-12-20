import type { TownCharacter, TownCharactersByIdParams } from "../town-characters/town-characters-model.js";
import type { UserId } from "../users/users-model.js";

export type UserCharacterInteraction = {
    character_id: TownCharacter["id"];
    last_gift_date: string | null;
    last_talk_date: string | null;
};

export type UserCharacterInteractionsByCharactersParams<Transaction> = TownCharactersByIdParams & {
    userId: UserId["id"];
    clientTx: Transaction;
};

export type UserCharacterInteractionData = { last_gift_date?: string; last_talk_date?: string };
export type UpsertUserCharacterInteractionParams<Transaction> = {
    clientTx: Transaction;
    userId: UserId["id"];
    characterId: TownCharacter["id"];
    data: UserCharacterInteractionData;
};
