import type { ForumPostId, GetAllForumPostsParams, GetForumPostParams, CreateForumPostParams, UpdateForumPostParams, DeleteForumPostParams, ForumPostDetails, GetInitialForumPostParams, CountForumPostsParams, GetForumPostIdsByThreadsParams } from "../types/forum-posts/forum-posts-model.js";

export default interface ForumPostsModel<Transaction> {
    /**
     * Returns post identifiers for the selected threads
     *
     * @param params.clientTx Transaction client
     * @param params.threadIds Thread identifiers
     * @returns Matching identifiers
     */
    getIdsByThreads(params: GetForumPostIdsByThreadsParams<Transaction>): Promise<ForumPostId[]>;

    /**
     * Returns forum posts
     *
     * @param params.clientTx Transaction client
     * @param params.page Page number
     * @param params.limit Page size
     * @param params.thread_id Thread identifier
     * @returns Matching records
     */
    getAll(params: GetAllForumPostsParams<Transaction>): Promise<ForumPostDetails[]>;

    /**
     * Returns a post
     *
     * @param params.id Post identifier
     * @param params.clientTx Transaction client
     * @param params.lock Locks the row for writing
     * @returns Post or null when absent
     */
    getById(params: GetForumPostParams<Transaction>): Promise<ForumPostDetails | null>;

    /**
     * Returns the initial post of a thread
     *
     * @param params.thread_id Thread identifier
     * @param params.clientTx Transaction client
     * @returns Initial post or null when absent
     */
    getInitial(params: GetInitialForumPostParams<Transaction>): Promise<ForumPostDetails | null>;

    /**
     * Counts matching posts
     *
     * @param params.clientTx Transaction client
     * @param params.thread_id Thread identifier
     * @returns Matching record count
     */
    count(params: CountForumPostsParams<Transaction>): Promise<number>;

    /**
     * Inserts a post
     *
     * @param params.post Post data
     * @param params.clientTx Transaction client
     * @returns Created post
     */
    insert(params: CreateForumPostParams<Transaction>): Promise<ForumPostDetails>;

    /**
     * Updates a post
     *
     * @param params.id Post identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated post or null when absent
     */
    update(params: UpdateForumPostParams<Transaction>): Promise<ForumPostDetails | null>;

    /**
     * Deletes a post
     *
     * @param params.id Post identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier or null when absent
     */
    delete(params: DeleteForumPostParams<Transaction>): Promise<ForumPostId | null>;
}
