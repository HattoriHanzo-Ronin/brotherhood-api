import type SquadCatsModel from "../../models/squad-cats-model.js";

export type SquadCatsServiceDependencies<Transaction> = {
    squadCatsModel: SquadCatsModel<Transaction>;
    entityError: (error: unknown) => void;
};
