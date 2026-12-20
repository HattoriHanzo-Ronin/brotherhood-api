import type SquadCatSkinsModel from "../../models/squad-cat-skins-model.js";

export type SquadCatSkinsServiceDependencies<Transaction> = {
    squadCatSkinsModel: SquadCatSkinsModel<Transaction>;
    entityError: (error: unknown) => void;
};
