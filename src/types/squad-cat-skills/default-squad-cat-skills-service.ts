import type SquadCatSkillsModel from "../../models/squad-cat-skills-model.js";

export type SquadCatSkillsServiceDependencies<Transaction> = {
    squadCatSkillsModel: SquadCatSkillsModel<Transaction>;
    entityError: (error: unknown) => void;
};
