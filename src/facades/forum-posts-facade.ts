import type { ForumImageId } from "../types/forum-images/forum-images-service.js";
import type { GetForumPostImageParams, UploadForumPostImageParams, DeleteForumPostImageParams } from "../types/forum-posts/forum-posts-facade.js";
import type { ForumPostDetails, ForumPostId, ForumPostsQuery, ForumPostsPage } from "../types/forum-posts/forum-posts-model.js";
import type { CreateForumPostFacadeParams, UpdateForumPostFacadeParams, DeleteForumPostFacadeParams } from "../types/forum-posts/forum-posts-facade.js";

export default interface ForumPostsFacade {
    /**
     * Returns forum posts
     *
     * @param params.page Page number
     * @param params.limit Page size
     * @param params.thread_id Thread identifier
     * @returns Matching records
     */
    getAll(params: ForumPostsQuery): Promise<ForumPostsPage>;

    /**
     * Returns a post
     *
     * @param params.id Post identifier
     * @returns Post details
     */
    getById(params: ForumPostId): Promise<ForumPostDetails>;

    /**
     * Creates a post
     *
     * @param params.authUser Authenticated user
     * @param params.post Post data
     * @returns Created post
     */
    create(params: CreateForumPostFacadeParams): Promise<ForumPostDetails>;

    /**
     * Updates a post
     *
     * @param params.authUser Authenticated user
     * @param params.id Post identifier
     * @param params.data Fields to update
     * @returns Updated post
     */
    update(params: UpdateForumPostFacadeParams): Promise<ForumPostDetails>;

    /**
     * Deletes a post
     *
     * @param params.authUser Authenticated user
     * @param params.id Post identifier
     * @returns Deleted identifier
     */
    delete(params: DeleteForumPostFacadeParams): Promise<ForumPostId>;

    /**
     * Lists attachments of a forum post
     *
     * @param params.id Post identifier
     * @returns Attachment identifiers
     */
    listImages(params: ForumPostId): Promise<ForumImageId[]>;

    /**
     * Returns a forum attachment
     *
     * @param params.id Post identifier
     * @param params.userId Uploader identifier
     * @param params.imageId Attachment identifier
     * @returns WebP bytes
     */
    getImage(params: GetForumPostImageParams): Promise<Buffer>;

    /**
     * Adds an attachment as the authenticated user
     *
     * @param params.id Post identifier
     * @param params.authUser Authenticated forum user
     * @param params.bytes Original image bytes
     * @param params.contentType Validated media type
     * @returns Attachment identifiers
     */
    uploadImage(params: UploadForumPostImageParams): Promise<ForumImageId>;

    /**
     * Deletes an attachment owned by the user or moderated by an administrator
     *
     * @param params.id Post identifier
     * @param params.authUser Authenticated forum user
     * @param params.userId Uploader identifier
     * @param params.imageId Attachment identifier
     */
    deleteImage(params: DeleteForumPostImageParams): Promise<void>;
}
