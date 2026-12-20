import type { UserCharacterInteraction, UserCharacterInteractionData } from "../user-character-interactions/user-character-interactions-model.js";
import type { AuthUserParams } from "../auth/auth-facade.js";
import type { CharacterGiftData, CharacterGiftResponse } from "../character-gifts/character-gifts-model.js";
import type { TownCharacter, TownCharacterData, TownCharacterId } from "./town-characters-model.js";

export type TownCharacterWithGifts = TownCharacter & { gifts: CharacterGiftResponse[] };
export type TownCharacterResponse = TownCharacterWithGifts & { interaction: Omit<UserCharacterInteraction, "character_id"> | null };

export type GetTownCharactersParams = Partial<AuthUserParams>;
export type TownCharactersResponse = TownCharacterResponse[];

export type CreateTownCharacter = TownCharacterData & { gifts: CharacterGiftData[] };
export type CreateTownCharacterFacadeParams = AuthUserParams & { character: CreateTownCharacter };
export type UpdateTownCharacter = Partial<CreateTownCharacter>;
export type UpdateTownCharacterFacadeParams = AuthUserParams & TownCharacterId & { data: UpdateTownCharacter };
export type DeleteTownCharacterFacadeParams = AuthUserParams & TownCharacterId;

export type UpdateTownCharacterGiftParams = AuthUserParams & TownCharacterId & { giftId: string; friendship_points: number };
export type AddTownCharacterGiftParams = AuthUserParams & TownCharacterId & { gift: CharacterGiftData };
export type UpdateTownCharacterInteractionParams = AuthUserParams & TownCharacterId & { data: UserCharacterInteractionData };
