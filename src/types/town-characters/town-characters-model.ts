import type { CvzEvent } from "../cvz-events/cvz-events-model.js";

export type TownCharacter = { id: string; name: string; event_id: CvzEvent["id"] | null; event: CvzEvent | null };
export type TownCharactersByIdParams = { characterIds: TownCharacter["id"][] };
export type TownCharacterId = Pick<TownCharacter, "id">;
export type GetTownCharacterParams<Transaction> = TownCharacterId & { clientTx: Transaction; lock?: boolean };
export type DeleteTownCharacterParams<Transaction> = TownCharacterId & { clientTx: Transaction };
export type TownCharacterData = Pick<TownCharacter, "name"> & Partial<Pick<TownCharacter, "event_id">>;
export type CreateTownCharacterParams<Transaction> = { clientTx: Transaction; character: TownCharacterData };
export type UpdateTownCharacterParams<Transaction> = TownCharacterId & { clientTx: Transaction; data: Partial<TownCharacterData> };

export type GetAllTownCharactersParams<Transaction> = { clientTx: Transaction };
