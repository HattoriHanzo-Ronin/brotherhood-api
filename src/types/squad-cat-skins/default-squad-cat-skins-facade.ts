import type SquadCatSkinsService from "../../services/squad-cat-skins-service.js";
import type SquadCatsService from "../../services/squad-cats-service.js";
import type CharacterImagesService from "../../services/character-images-service.js";

export type SquadCatSkinsFacadeDependencies<Transaction> = {
    squadCatSkinsService: SquadCatSkinsService<Transaction>;
    squadCatsService: SquadCatsService<Transaction>;
    squadCatSkinImagesService: CharacterImagesService;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
