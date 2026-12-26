import type ForumGroupsService from "../forum-groups-service.js";
import type { ForumGroupsServiceDependencies } from "../../types/forum-groups/default-forum-groups-service.js";
import type { GetAllForumGroupsParams, GetForumGroupParams, CreateForumGroupParams, UpdateForumGroupParams, DeleteForumGroupParams } from "../../types/forum-groups/forum-groups-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default forum groups service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumGroupsService<Transaction> implements ForumGroupsService<Transaction> {
    constructor(private readonly dependencies: ForumGroupsServiceDependencies<Transaction>) {}

    getAll(params: GetAllForumGroupsParams<Transaction>) {
        return this.dependencies.forumGroupsModel.getAll(params);
    }

    async getById(params: GetForumGroupParams<Transaction>) {
        const group = await this.dependencies.forumGroupsModel.getById(params);
        if (!group) {
            this.notFound();
        }

        return group;
    }

    async create(params: CreateForumGroupParams<Transaction>) {
        try {
            return await this.dependencies.forumGroupsModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateForumGroupParams<Transaction>) {
        try {
            const result = await this.dependencies.forumGroupsModel.update(params);
            if (!result) {
                this.notFound();
            }

            return result;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteForumGroupParams<Transaction>) {
        try {
            const result = await this.dependencies.forumGroupsModel.delete(params);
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
        throw new ApiError(404, API_ERROR.forumGroupNotFound, "Grupo no encontrado");
    }
}
