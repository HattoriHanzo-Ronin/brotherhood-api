import type ForumPostsService from "../forum-posts-service.js";
import type { ForumPostsServiceDependencies } from "../../types/forum-posts/default-forum-posts-service.js";
import type { GetAllForumPostsParams, GetForumPostParams, CreateForumPostParams, UpdateForumPostParams, DeleteForumPostParams, GetInitialForumPostParams, CountForumPostsParams, GetForumPostIdsByThreadsParams } from "../../types/forum-posts/forum-posts-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default forum posts service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumPostsService<Transaction> implements ForumPostsService<Transaction> {
    constructor(private readonly dependencies: ForumPostsServiceDependencies<Transaction>) {}

    getIdsByThreads(params: GetForumPostIdsByThreadsParams<Transaction>) {
        return this.dependencies.forumPostsModel.getIdsByThreads(params);
    }

    getAll(params: GetAllForumPostsParams<Transaction>) {
        return this.dependencies.forumPostsModel.getAll(params);
    }

    async getById(params: GetForumPostParams<Transaction>) {
        const post = await this.dependencies.forumPostsModel.getById(params);
        if (!post) {
            this.notFound();
        }

        return post;
    }

    async getInitial(params: GetInitialForumPostParams<Transaction>) {
        const post = await this.dependencies.forumPostsModel.getInitial(params);
        if (!post) {
            this.notFound();
        }

        return post;
    }

    count(params: CountForumPostsParams<Transaction>) {
        return this.dependencies.forumPostsModel.count(params);
    }

    async create(params: CreateForumPostParams<Transaction>) {
        try {
            return await this.dependencies.forumPostsModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateForumPostParams<Transaction>) {
        try {
            const result = await this.dependencies.forumPostsModel.update(params);
            if (!result) {
                this.notFound();
            }

            return result;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteForumPostParams<Transaction>) {
        try {
            const result = await this.dependencies.forumPostsModel.delete(params);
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
        throw new ApiError(404, API_ERROR.forumPostNotFound, "Post no encontrado");
    }
}
