import type SquadCatSkinsService from "../squad-cat-skins-service.js";
import type { SquadCatSkinsServiceDependencies } from "../../types/squad-cat-skins/default-squad-cat-skins-service.js";
import type { GetAllSquadCatSkinsParams, SquadCatSkinsByCatsParams, GetSquadCatSkinParams, CreateSquadCatSkinParams, UpdateSquadCatSkinParams, DeleteSquadCatSkinParams } from "../../types/squad-cat-skins/squad-cat-skins-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default squad cat skins service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatSkinsService<Transaction> implements SquadCatSkinsService<Transaction> {
    constructor(private readonly dependencies: SquadCatSkinsServiceDependencies<Transaction>) {}

    getAll(params: GetAllSquadCatSkinsParams<Transaction>) {
        return this.dependencies.squadCatSkinsModel.getAll(params);
    }

    getByCats(params: SquadCatSkinsByCatsParams<Transaction>) {
        return this.dependencies.squadCatSkinsModel.getByCats(params);
    }

    async getById(params: GetSquadCatSkinParams<Transaction>) {
        const skin = await this.dependencies.squadCatSkinsModel.getById(params);
        if (!skin) {
            this.notFound();
        }

        return skin;
    }

    async create(params: CreateSquadCatSkinParams<Transaction>) {
        try {
            return await this.dependencies.squadCatSkinsModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateSquadCatSkinParams<Transaction>) {
        try {
            const skin = await this.dependencies.squadCatSkinsModel.update(params);
            if (!skin) {
                this.notFound();
            }

            return skin;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteSquadCatSkinParams<Transaction>) {
        const skin = await this.dependencies.squadCatSkinsModel.delete(params);
        if (!skin) {
            this.notFound();
        }

        return skin;
    }

    private notFound(): never {
        throw new ApiError(404, API_ERROR.squadCatSkinNotFound, "La skin no existe");
    }
}
