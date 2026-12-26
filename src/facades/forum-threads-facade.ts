import type { ForumThreadDetails, ForumThreadId, ForumThreadsQuery, ForumThreadsPage } from "../types/forum-threads/forum-threads-model.js";
import type { CreateForumThreadFacadeParams, UpdateForumThreadFacadeParams, DeleteForumThreadFacadeParams } from "../types/forum-threads/forum-threads-facade.js";

export default interface ForumThreadsFacade {
    /**
     * Returns forum threads
     *
     * @param params.page Page number
     * @param params.limit Page size
     * @param params.category_id Optional category identifier
     * @param params.search Optional title substring
     * @param params.sort Thread ordering
     * @returns Matching records
     */
    getAll(params: ForumThreadsQuery): Promise<ForumThreadsPage>;

    /**
     * Returns a thread
     *
     * @param params.id Thread identifier
     * @returns Thread details
     */
    getById(params: ForumThreadId): Promise<ForumThreadDetails>;

    /**
     * Creates a thread
     *
     * @param params.authUser Authenticated user
     * @param params.thread Thread data
     * @returns Created thread
     */
    create(params: CreateForumThreadFacadeParams): Promise<ForumThreadDetails>;

    /**
     * Updates a thread
     *
     * @param params.authUser Authenticated user
     * @param params.id Thread identifier
     * @param params.data Fields to update
     * @returns Updated thread
     */
    update(params: UpdateForumThreadFacadeParams): Promise<ForumThreadDetails>;

    /**
     * Deletes a thread
     *
     * @param params.authUser Authenticated user
     * @param params.id Thread identifier
     * @returns Deleted identifier
     */
    delete(params: DeleteForumThreadFacadeParams): Promise<ForumThreadId>;
}
