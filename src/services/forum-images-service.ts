import type { ForumImageId, CleanupForumImagesParams, ConvertForumImageParams, ForumPostImagesLocation, SaveForumImageParams, StoredForumImage } from "../types/forum-images/forum-images-service.js";

export default interface ForumImagesService {
    /**
     * Converts a forum attachment to WebP
     *
     * @param params.bytes Original image bytes
     * @param params.contentType Validated input format
     * @returns WebP bytes
     */
    convert(params: ConvertForumImageParams): Promise<Buffer>;

    /**
     * Saves an attachment under a new identifier
     *
     * @param params.postId Post identifier
     * @param params.userId Uploader identifier
     * @param params.bytes WebP bytes
     * @returns Attachment identifier
     */
    save(params: SaveForumImageParams): Promise<ForumImageId>;

    /**
     * Returns attachment identifiers for a post
     *
     * @param params.postId Post identifier
     * @returns Attachment identifiers
     */
    list(params: ForumPostImagesLocation): Promise<ForumImageId[]>;

    /**
     * Returns a stored attachment
     *
     * @param params.postId Post identifier
     * @param params.userId Uploader identifier
     * @param params.imageId Attachment identifier
     * @returns WebP bytes
     */
    get(params: StoredForumImage): Promise<Buffer>;

    /**
     * Deletes an attachment
     *
     * @param params.postId Post identifier
     * @param params.userId Uploader identifier
     * @param params.imageId Attachment identifier
     */
    delete(params: StoredForumImage): Promise<void>;

    /**
     * Cleans up attachments after their posts were deleted
     *
     * @param params.postIds Deleted post identifiers
     */
    cleanup(params: CleanupForumImagesParams): Promise<void>;
}
