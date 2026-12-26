import type { ForumGroup, ForumGroupId } from "../types/forum-groups/forum-groups-model.js";
import type { CreateForumGroupFacadeParams, UpdateForumGroupFacadeParams } from "../types/forum-groups/forum-groups-facade.js";

export default interface ForumGroupsFacade {
    /**
     * Returns forum groups
     *
     * @returns Matching records
     */
    getAll(): Promise<ForumGroup[]>;

    /**
     * Returns a group
     *
     * @param params.id Group identifier
     * @returns Group details
     */
    getById(params: ForumGroupId): Promise<ForumGroup>;

    /**
     * Creates a group
     *
     * @param params.group Group data
     * @returns Created group
     */
    create(params: CreateForumGroupFacadeParams): Promise<ForumGroup>;

    /**
     * Updates a group
     *
     * @param params.id Group identifier
     * @param params.data Fields to update
     * @returns Updated group
     */
    update(params: UpdateForumGroupFacadeParams): Promise<ForumGroup>;

    /**
     * Deletes a group
     *
     * @param params.id Group identifier
     * @returns Deleted identifier
     */
    delete(params: ForumGroupId): Promise<ForumGroupId>;
}
