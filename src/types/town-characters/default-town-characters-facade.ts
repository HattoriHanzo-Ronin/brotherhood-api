import type { CharacterGiftData } from "../character-gifts/character-gifts-model.js";
import type GiftsService from "../../services/gifts-service.js";
import type TownCharactersMapper from "../../mappers/town-characters-mapper.js";
import type CharacterImagesService from "../../services/character-images-service.js";
import type CharacterGiftsService from "../../services/character-gifts-service.js";
import type TownCharactersService from "../../services/town-characters-service.js";
import type UserCharacterInteractionsService from "../../services/user-character-interactions-service.js";

export type TownCharactersFacadeDependencies<Transaction> = {
    townCharactersService: TownCharactersService<Transaction>;
    giftsService: GiftsService<Transaction>;
    characterGiftsService: CharacterGiftsService<Transaction>;
    characterImagesService: CharacterImagesService;
    userCharacterInteractionsService: UserCharacterInteractionsService<Transaction>;
    townCharactersMapper: TownCharactersMapper;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};

export type SaveTownCharacterGiftsParams<Transaction> = {
    clientTx: Transaction;
    characterId: string;
    gifts: CharacterGiftData[];
    replace: boolean;
};
