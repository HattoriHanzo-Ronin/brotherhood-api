import type { ForumCategory, ForumCategoryId, GetAllForumCategoriesParams, GetForumCategoryParams, CreateForumCategoryParams, UpdateForumCategoryParams, DeleteForumCategoryParams } from "../types/forum-categories/forum-categories-model.js";

export default interface ForumCategoriesModel<Transaction> {
    /**
     * Returns forum categories
     *
     * @param params.clientTx Transaction client
     * @param params.group_id Optional group identifier
     * @param [params.lock] Locks matching categories for the transaction
     * @returns Matching records
     */
    getAll(params: GetAllForumCategoriesParams<Transaction>): Promise<ForumCategory[]>;

    /**
     * Returns a category
     *
     * @param params.id Category identifier
     * @param params.clientTx Transaction client
     * @param params.lock Locks the row for writing
     * @returns Category or null when absent
     */
    getById(params: GetForumCategoryParams<Transaction>): Promise<ForumCategory | null>;

    /**
     * Inserts a category
     *
     * @param params.category Category data
     * @param params.clientTx Transaction client
     * @returns Created category
     */
    insert(params: CreateForumCategoryParams<Transaction>): Promise<ForumCategory>;

    /**
     * Updates a category
     *
     * @param params.id Category identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated category or null when absent
     */
    update(params: UpdateForumCategoryParams<Transaction>): Promise<ForumCategory | null>;

    /**
     * Deletes a category
     *
     * @param params.id Category identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier or null when absent
     */
    delete(params: DeleteForumCategoryParams<Transaction>): Promise<ForumCategoryId | null>;
}
