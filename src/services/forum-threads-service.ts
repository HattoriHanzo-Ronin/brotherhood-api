import type { ForumThread, ForumThreadId, GetAllForumThreadsParams, GetForumThreadParams, CreateForumThreadParams, UpdateForumThreadParams, DeleteForumThreadParams, ForumThreadDetails, CountForumThreadsParams, GetForumThreadDetailsParams, LockForumThreadsByCategoriesParams } from "../types/forum-threads/forum-threads-model.js";

export default interface ForumThreadsService<Transaction> {
    /**
     * Locks and returns threads in the selected categories
     *
     * @param params.clientTx Transaction client
     * @param params.categoryIds Category identifiers
     * @returns Matching identifiers
     */
    lockByCategories(params: LockForumThreadsByCategoriesParams<Transaction>): Promise<ForumThreadId[]>;

    /**
     * Returns forum threads
     *
     * @param params.clientTx Transaction client
     * @param params.page Page number
     * @param params.limit Page size
     * @param params.category_id Optional category identifier
     * @param params.search Optional title substring
     * @param params.sort Thread ordering
     * @returns Matching records
     */
    getAll(params: GetAllForumThreadsParams<Transaction>): Promise<ForumThreadDetails[]>;

    /**
     * Returns a thread
     *
     * @param params.id Thread identifier
     * @param params.clientTx Transaction client
     * @param params.lock Locks the row for writing
     * @returns Thread
     */
    getById(params: GetForumThreadParams<Transaction>): Promise<ForumThread>;

    /**
     * Returns a thread with publication details
     *
     * @param params.id Thread identifier
     * @param params.clientTx Transaction client
     * @returns Thread details
     */
    getDetails(params: GetForumThreadDetailsParams<Transaction>): Promise<ForumThreadDetails>;

    /**
     * Counts matching threads
     *
     * @param params.clientTx Transaction client
     * @param params.category_id Category filter
     * @param params.search Optional title substring
     * @returns Matching record count
     */
    count(params: CountForumThreadsParams<Transaction>): Promise<number>;

    /**
     * Creates a thread
     *
     * @param params.thread Thread data
     * @param params.clientTx Transaction client
     * @returns Created thread
     */
    create(params: CreateForumThreadParams<Transaction>): Promise<ForumThread>;

    /**
     * Updates a thread
     *
     * @param params.id Thread identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated thread
     */
    update(params: UpdateForumThreadParams<Transaction>): Promise<ForumThread>;

    /**
     * Deletes a thread
     *
     * @param params.id Thread identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier
     */
    delete(params: DeleteForumThreadParams<Transaction>): Promise<ForumThreadId>;
}
