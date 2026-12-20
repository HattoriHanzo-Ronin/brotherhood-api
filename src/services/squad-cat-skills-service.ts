import type { SquadCatSkill, SquadCatSkillsByCatsParams, SaveSquadCatSkillsParams } from "../types/squad-cat-skills/squad-cat-skills-model.js";

export default interface SquadCatSkillsService<Transaction> {
    /**
     * Returns skills for the specified cats
     *
     * @param params.clientTx Transaction client
     * @param params.catIds Cat identifiers
     * @returns Cat skills
     */
    getByCats(params: SquadCatSkillsByCatsParams<Transaction>): Promise<SquadCatSkill[]>;

    /**
     * Saves the skills of a new cat
     *
     * @param params.clientTx Transaction client
     * @param params.catId Cat identifier
     * @param params.skills Skill data
     * @returns Stored skills
     */
    createMany(params: SaveSquadCatSkillsParams<Transaction>): Promise<SquadCatSkill[]>;

    /**
     * Replaces the skill list of an existing cat
     *
     * @param params.clientTx Transaction client
     * @param params.catId Cat identifier
     * @param params.skills Skill data
     * @returns Stored skills
     */
    replace(params: SaveSquadCatSkillsParams<Transaction>): Promise<SquadCatSkill[]>;
}
