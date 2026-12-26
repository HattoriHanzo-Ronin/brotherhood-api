import type { ForumGroup, ForumGroupId, GetAllForumGroupsParams, GetForumGroupParams, CreateForumGroupParams, UpdateForumGroupParams, DeleteForumGroupParams } from "../types/forum-groups/forum-groups-model.js";

export default interface ForumGroupsModel<Transaction> {
    /**
     * Returns forum groups
     *
     * @param params.clientTx Transaction client
     * @returns Matching records
     */
    getAll(params: GetAllForumGroupsParams<Transaction>): Promise<ForumGroup[]>;

    /**
     * Returns a group
     *
     * @param params.id Group identifier
     * @param params.clientTx Transaction client
     * @param params.lock Locks the row for writing
     * @returns Group or null when absent
     */
    getById(params: GetForumGroupParams<Transaction>): Promise<ForumGroup | null>;

    /**
     * Inserts a group
     *
     * @param params.group Group data
     * @param params.clientTx Transaction client
     * @returns Created group
     */
    insert(params: CreateForumGroupParams<Transaction>): Promise<ForumGroup>;

    /**
     * Updates a group
     *
     * @param params.id Group identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated group or null when absent
     */
    update(params: UpdateForumGroupParams<Transaction>): Promise<ForumGroup | null>;

    /**
     * Deletes a group
     *
     * @param params.id Group identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier or null when absent
     */
    delete(params: DeleteForumGroupParams<Transaction>): Promise<ForumGroupId | null>;
}
