import type { UserCharacterInteraction, UserCharacterInteractionData } from "../user-character-interactions/user-character-interactions-model.js";
import type { CharacterGiftData } from "../character-gifts/character-gifts-model.js";
import type { CharacterGiftResponse } from "../character-gifts/character-gifts-model.js";
import type { RequestHandler } from "express";
import type TownCharactersFacade from "../../facades/town-characters-facade.js";
import type { CreateTownCharacter, TownCharacterResponse, TownCharacterWithGifts, UpdateTownCharacter } from "./town-characters-facade.js";
import type { TownCharacterId } from "./town-characters-model.js";

export type TownCharactersControllerDependencies = { townCharactersFacade: TownCharactersFacade };
export type GetAllTownCharactersHandler = RequestHandler<Record<string, never>, TownCharacterResponse[]>;
export type CreateTownCharacterHandler = RequestHandler<Record<string, never>, TownCharacterWithGifts, CreateTownCharacter>;
export type UpdateTownCharacterHandler = RequestHandler<TownCharacterId, TownCharacterWithGifts, UpdateTownCharacter>;
export type GetTownCharacterImageHandler = RequestHandler<TownCharacterId, Buffer>;
export type SaveTownCharacterImageHandler = RequestHandler<TownCharacterId, void, Buffer>;
export type DeleteTownCharacterHandler = RequestHandler<TownCharacterId, TownCharacterId>;
export type UpdateTownCharacterGiftHandler = RequestHandler<TownCharacterId & { giftId: string }, CharacterGiftResponse, { friendship_points: number }>;
export type AddTownCharacterGiftHandler = RequestHandler<TownCharacterId, CharacterGiftResponse, CharacterGiftData>;
export type UpdateTownCharacterInteractionHandler = RequestHandler<TownCharacterId, UserCharacterInteraction, UserCharacterInteractionData>;
