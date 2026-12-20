import type TownCharactersService from "../town-characters-service.js";
import type { TownCharactersServiceDependencies } from "../../types/town-characters/default-town-characters-service.js";
import type { GetAllTownCharactersParams, CreateTownCharacterParams, DeleteTownCharacterParams, GetTownCharacterParams, UpdateTownCharacterParams } from "../../types/town-characters/town-characters-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default town characters service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultTownCharactersService<Transaction> implements TownCharactersService<Transaction> {
    constructor(private readonly dependencies: TownCharactersServiceDependencies<Transaction>) {}

    getAll(params?: GetAllTownCharactersParams<Transaction>) {
        return this.dependencies.townCharactersModel.getAll(params);
    }

    async create(params: CreateTownCharacterParams<Transaction>) {
        const { townCharactersModel, entityError } = this.dependencies;
        try {
            return await townCharactersModel.insert(params);
        } catch (error) {
            entityError(error);
            throw error;
        }
    }

    async update(params: UpdateTownCharacterParams<Transaction>) {
        const { townCharactersModel, entityError } = this.dependencies;
        try {
            const character = await townCharactersModel.update(params);
            if (!character) {
                this.notFound();
            }

            return character;
        } catch (error) {
            entityError(error);
            throw error;
        }
    }

    async getById(params: GetTownCharacterParams<Transaction>) {
        const character = await this.dependencies.townCharactersModel.getById(params);
        if (!character) {
            this.notFound();
        }

        return character;
    }

    async delete(params: DeleteTownCharacterParams<Transaction>) {
        const character = await this.dependencies.townCharactersModel.delete(params);
        if (!character) {
            this.notFound();
        }

        return character;
    }

    private notFound(): never {
        throw new ApiError({ message: "El personaje no existe", status: 404, apiError: API_ERROR.townCharacterNotFound });
    }
}
