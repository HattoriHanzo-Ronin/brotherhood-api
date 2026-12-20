import type SquadCatsService from "../squad-cats-service.js";
import type { SquadCatsServiceDependencies } from "../../types/squad-cats/default-squad-cats-service.js";
import type { GetAllSquadCatsParams, GetSquadCatParams, CreateSquadCatParams, DeleteSquadCatParams, UpdateSquadCatParams } from "../../types/squad-cats/squad-cats-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default squad cats service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatsService<Transaction> implements SquadCatsService<Transaction> {
    constructor(private readonly dependencies: SquadCatsServiceDependencies<Transaction>) {}

    getAll(params: GetAllSquadCatsParams<Transaction>) {
        return this.dependencies.squadCatsModel.getAll(params);
    }

    async getById(params: GetSquadCatParams<Transaction>) {
        const cat = await this.dependencies.squadCatsModel.getById(params);
        if (!cat) {
            this.notFound();
        }

        return cat;
    }

    async create(params: CreateSquadCatParams<Transaction>) {
        const { squadCatsModel, entityError } = this.dependencies;
        try {
            return await squadCatsModel.insert(params);
        } catch (error) {
            entityError(error);
            throw error;
        }
    }

    async update(params: UpdateSquadCatParams<Transaction>) {
        const { squadCatsModel, entityError } = this.dependencies;
        try {
            const cat = await squadCatsModel.update(params);
            if (!cat) {
                this.notFound();
            }

            return cat;
        } catch (error) {
            entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteSquadCatParams<Transaction>) {
        const cat = await this.dependencies.squadCatsModel.delete(params);
        if (!cat) {
            this.notFound();
        }

        return cat;
    }

    private notFound(): never {
        throw new ApiError({ message: "El gato de escuadrón no existe", status: 404, apiError: API_ERROR.squadCatNotFound });
    }
}
