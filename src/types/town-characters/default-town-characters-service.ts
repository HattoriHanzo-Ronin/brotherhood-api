import type TownCharactersModel from "../../models/town-characters-model.js";

export type TownCharactersServiceDependencies<Transaction> = { townCharactersModel: TownCharactersModel<Transaction>; entityError: (error: unknown) => void };
