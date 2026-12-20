import type SquadCatSkinsService from "../../services/squad-cat-skins-service.js";
import type SquadCatsMapper from "../../mappers/squad-cats-mapper.js";
import type SquadCatsService from "../../services/squad-cats-service.js";
import type SquadCatSkillsService from "../../services/squad-cat-skills-service.js";
import type CharacterImagesService from "../../services/character-images-service.js";

export type SquadCatsFacadeDependencies<Transaction> = {
    squadCatImagesService: CharacterImagesService;
    squadCatSkinsService: SquadCatSkinsService<Transaction>;
    squadCatSkinImagesService: CharacterImagesService;
    squadCatsService: SquadCatsService<Transaction>;
    squadCatSkillsService: SquadCatSkillsService<Transaction>;
    squadCatsMapper: SquadCatsMapper;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};
