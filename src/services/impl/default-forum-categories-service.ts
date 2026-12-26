import type ForumCategoriesService from "../forum-categories-service.js";
import type { ForumCategoriesServiceDependencies } from "../../types/forum-categories/default-forum-categories-service.js";
import type { GetAllForumCategoriesParams, GetForumCategoryParams, CreateForumCategoryParams, UpdateForumCategoryParams, DeleteForumCategoryParams } from "../../types/forum-categories/forum-categories-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default forum categories service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumCategoriesService<Transaction> implements ForumCategoriesService<Transaction> {
    constructor(private readonly dependencies: ForumCategoriesServiceDependencies<Transaction>) {}

    getAll(params: GetAllForumCategoriesParams<Transaction>) {
        return this.dependencies.forumCategoriesModel.getAll(params);
    }

    async getById(params: GetForumCategoryParams<Transaction>) {
        const category = await this.dependencies.forumCategoriesModel.getById(params);
        if (!category) {
            this.notFound();
        }

        return category;
    }

    async create(params: CreateForumCategoryParams<Transaction>) {
        try {
            return await this.dependencies.forumCategoriesModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateForumCategoryParams<Transaction>) {
        try {
            const result = await this.dependencies.forumCategoriesModel.update(params);
            if (!result) {
                this.notFound();
            }

            return result;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteForumCategoryParams<Transaction>) {
        try {
            const result = await this.dependencies.forumCategoriesModel.delete(params);
            if (!result) {
                this.notFound();
            }

            return result;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    private notFound(): never {
        throw new ApiError(404, API_ERROR.forumCategoryNotFound, "Categoría no encontrado");
    }
}
