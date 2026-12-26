import type ForumThreadsService from "../forum-threads-service.js";
import type { ForumThreadsServiceDependencies } from "../../types/forum-threads/default-forum-threads-service.js";
import type { GetAllForumThreadsParams, GetForumThreadParams, CreateForumThreadParams, UpdateForumThreadParams, DeleteForumThreadParams, CountForumThreadsParams, GetForumThreadDetailsParams, LockForumThreadsByCategoriesParams } from "../../types/forum-threads/forum-threads-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default forum threads service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumThreadsService<Transaction> implements ForumThreadsService<Transaction> {
    constructor(private readonly dependencies: ForumThreadsServiceDependencies<Transaction>) {}

    lockByCategories(params: LockForumThreadsByCategoriesParams<Transaction>) {
        return this.dependencies.forumThreadsModel.lockByCategories(params);
    }

    getAll(params: GetAllForumThreadsParams<Transaction>) {
        return this.dependencies.forumThreadsModel.getAll(params);
    }

    async getById(params: GetForumThreadParams<Transaction>) {
        const thread = await this.dependencies.forumThreadsModel.getById(params);
        if (!thread) {
            this.notFound();
        }

        return thread;
    }

    async getDetails(params: GetForumThreadDetailsParams<Transaction>) {
        const thread = await this.dependencies.forumThreadsModel.getDetails(params);
        if (!thread) {
            this.notFound();
        }

        return thread;
    }

    count(params: CountForumThreadsParams<Transaction>) {
        return this.dependencies.forumThreadsModel.count(params);
    }

    async create(params: CreateForumThreadParams<Transaction>) {
        try {
            return await this.dependencies.forumThreadsModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateForumThreadParams<Transaction>) {
        try {
            const result = await this.dependencies.forumThreadsModel.update(params);
            if (!result) {
                this.notFound();
            }

            return result;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteForumThreadParams<Transaction>) {
        try {
            const result = await this.dependencies.forumThreadsModel.delete(params);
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
        throw new ApiError(404, API_ERROR.forumThreadNotFound, "Hilo no encontrado");
    }
}
