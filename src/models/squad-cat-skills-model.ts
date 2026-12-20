import type { SquadCatSkill, SquadCatSkillsByCatsParams, DeleteMissingSquadCatSkillsParams, UpsertSquadCatSkillsParams } from "../types/squad-cat-skills/squad-cat-skills-model.js";

export default interface SquadCatSkillsModel<Transaction> {
    /**
     * Returns the skills of the specified cats
     *
     * @param params.clientTx Transaction client
     * @param params.catIds Cat identifiers
     * @returns Cat skills
     */
    getByCats(params: SquadCatSkillsByCatsParams<Transaction>): Promise<SquadCatSkill[]>;

    /**
     * Inserts or updates skills by cat and name
     *
     * @param params.clientTx Transaction client
     * @param params.skills Skill records
     * @returns Stored skills
     */
    upsertMany(params: UpsertSquadCatSkillsParams<Transaction>): Promise<SquadCatSkill[]>;

    /**
     * Deletes skills whose names are absent from the submitted list
     *
     * @param params.clientTx Transaction client
     * @param params.catId Cat identifier
     * @param params.names Names of skills to keep
     */
    deleteMissing(params: DeleteMissingSquadCatSkillsParams<Transaction>): Promise<void>;
}
