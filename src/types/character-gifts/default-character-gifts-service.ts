import type CharacterGiftsModel from "../../models/character-gifts-model.js";

export type CharacterGiftsServiceDependencies<Transaction> = { characterGiftsModel: CharacterGiftsModel<Transaction> };
