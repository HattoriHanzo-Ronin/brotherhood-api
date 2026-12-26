import type { ForumPostId, GetAllForumPostsParams, GetForumPostParams, CreateForumPostParams, UpdateForumPostParams, DeleteForumPostParams, ForumPostDetails, GetInitialForumPostParams, CountForumPostsParams, GetForumPostIdsByThreadsParams } from "../types/forum-posts/forum-posts-model.js";

export default interface ForumPostsService<Transaction> {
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
     * @returns Post
     */
    getById(params: GetForumPostParams<Transaction>): Promise<ForumPostDetails>;

    /**
     * Returns the initial post of a thread
     *
     * @param params.thread_id Thread identifier
     * @param params.clientTx Transaction client
     * @returns Initial post
     */
    getInitial(params: GetInitialForumPostParams<Transaction>): Promise<ForumPostDetails>;

    /**
     * Counts matching posts
     *
     * @param params.clientTx Transaction client
     * @param params.thread_id Thread identifier
     * @returns Matching record count
     */
    count(params: CountForumPostsParams<Transaction>): Promise<number>;

    /**
     * Creates a post
     *
     * @param params.post Post data
     * @param params.clientTx Transaction client
     * @returns Created post
     */
    create(params: CreateForumPostParams<Transaction>): Promise<ForumPostDetails>;

    /**
     * Updates a post
     *
     * @param params.id Post identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated post
     */
    update(params: UpdateForumPostParams<Transaction>): Promise<ForumPostDetails>;

    /**
     * Deletes a post
     *
     * @param params.id Post identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier
     */
    delete(params: DeleteForumPostParams<Transaction>): Promise<ForumPostId>;
}
