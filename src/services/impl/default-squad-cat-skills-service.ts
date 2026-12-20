import type SquadCatSkillsService from "../squad-cat-skills-service.js";
import type { SquadCatSkillsServiceDependencies } from "../../types/squad-cat-skills/default-squad-cat-skills-service.js";
import type { SquadCatSkillsByCatsParams, SaveSquadCatSkillsParams } from "../../types/squad-cat-skills/squad-cat-skills-model.js";

/**
 * Default squad cat skills service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatSkillsService<Transaction> implements SquadCatSkillsService<Transaction> {
    constructor(private readonly dependencies: SquadCatSkillsServiceDependencies<Transaction>) {}

    getByCats(params: SquadCatSkillsByCatsParams<Transaction>) {
        return this.dependencies.squadCatSkillsModel.getByCats(params);
    }

    async createMany({ clientTx, catId, skills }: SaveSquadCatSkillsParams<Transaction>) {
        if (!skills.length) {
            return [];
        }

        const { squadCatSkillsModel, entityError } = this.dependencies;
        try {
            return await squadCatSkillsModel.upsertMany({
                clientTx,
                skills: skills.map((skill) => ({ ...skill, cat_id: catId }))
            });
        } catch (error) {
            entityError(error);
            throw error;
        }
    }

    async replace({ clientTx, catId, skills }: SaveSquadCatSkillsParams<Transaction>) {
        await this.dependencies.squadCatSkillsModel.deleteMissing({ clientTx, catId, names: skills.map(({ name }) => name) });
        return this.createMany({ clientTx, catId, skills });
    }
}
