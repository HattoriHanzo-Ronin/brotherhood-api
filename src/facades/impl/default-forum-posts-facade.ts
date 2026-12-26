import { FORUM_IMAGE_INPUT_TYPE } from "../../config/forum-images.js";
import type { GetForumPostParams } from "../../types/forum-posts/forum-posts-model.js";
import type { ForumPostImagesLocation } from "../../types/forum-images/forum-images-service.js";
import type ForumPostsFacade from "../forum-posts-facade.js";
import type { ForumPostsFacadeDependencies } from "../../types/forum-posts/default-forum-posts-facade.js";
import type { ForumPostId, ForumPostsQuery } from "../../types/forum-posts/forum-posts-model.js";
import type { CheckForumPostOwnerParams, GetForumPostImageParams, UploadForumPostImageParams, DeleteForumPostImageParams, CreateForumPostFacadeParams, DeleteForumPostFacadeParams, UpdateForumPostFacadeParams } from "../../types/forum-posts/forum-posts-facade.js";
import { USER_ROLE } from "../../config/constants.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

const { admin } = USER_ROLE;
const { aclPermissionDenied, forumThreadLocked, forumInitialPostRequired } = API_ERROR;

/**
 * Default forum posts facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumPostsFacade<Transaction> implements ForumPostsFacade {
    constructor(private readonly dependencies: ForumPostsFacadeDependencies<Transaction>) {}

    getAll({ thread_id, page, limit }: ForumPostsQuery) {
        const { forumPostsService, forumThreadsService, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            await forumThreadsService.getById({ id: thread_id, clientTx });
            const data = await forumPostsService.getAll({ thread_id, page, limit, clientTx });
            const total = await forumPostsService.count({ thread_id, clientTx });
            return { data, total, page, limit };
        });
    }

    getById({ id }: ForumPostId) {
        const { forumPostsService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumPostsService.getById({ id, clientTx }));
    }

    create({ authUser, post: { thread_id, content } }: CreateForumPostFacadeParams) {
        const { forumPostsService, forumThreadsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const thread = await forumThreadsService.getById({ id: thread_id, clientTx, lock: true });
            if (thread.is_locked) {
                throw new ApiError(409, forumThreadLocked, "El hilo está cerrado");
            }

            return forumPostsService.create({ post: { thread_id: thread.id, user_id: authUser.id, content, is_initial: false }, clientTx });
        });
    }

    update({ authUser, id, data }: UpdateForumPostFacadeParams) {
        const { forumPostsService, forumThreadsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const { thread_id } = await forumPostsService.getById({ id, clientTx });
            await forumThreadsService.getById({ id: thread_id, clientTx, lock: true });
            const post = await forumPostsService.getById({ id, clientTx, lock: true });
            this.checkOwner({ authUser, post });
            return forumPostsService.update({ id, data, clientTx });
        });
    }

    async delete({ authUser, id }: DeleteForumPostFacadeParams) {
        const { forumPostsService, forumThreadsService, forumImagesService, tx } = this.dependencies;
        const deleted = await tx(async (clientTx) => {
            const { thread_id } = await forumPostsService.getById({ id, clientTx });
            await forumThreadsService.getById({ id: thread_id, clientTx, lock: true });
            const post = await forumPostsService.getById({ id, clientTx, lock: true });
            this.checkOwner({ authUser, post });
            if (post.is_initial) {
                throw new ApiError(409, forumInitialPostRequired, "El post inicial solo se elimina al borrar el hilo");
            }

            return forumPostsService.delete({ id, clientTx });
        });
        await forumImagesService.cleanup({ postIds: [deleted.id] });
        return deleted;
    }

    listImages({ id }: ForumPostId) {
        const { forumImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => forumImagesService.list(await this.getImageLocation({ id, clientTx })));
    }

    getImage({ id, userId, imageId }: GetForumPostImageParams) {
        const { forumImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const location = await this.getImageLocation({ id, clientTx });
            return forumImagesService.get({ ...location, userId, imageId });
        });
    }

    async uploadImage({ id, authUser: { id: userId }, bytes, contentType }: UploadForumPostImageParams) {
        const { forumPostsService, forumImagesService, readSnapshot, tx } = this.dependencies;
        await readSnapshot((clientTx) => forumPostsService.getById({ id, clientTx }));
        const webp = contentType === FORUM_IMAGE_INPUT_TYPE.webp ? bytes : await forumImagesService.convert({ bytes, contentType });
        return tx(async (clientTx) => {
            const location = await this.getImageLocation({ id, clientTx });
            return forumImagesService.save({ ...location, userId, bytes: webp });
        });
    }

    deleteImage({ id, authUser, userId, imageId }: DeleteForumPostImageParams) {
        if (authUser.id !== userId.toLowerCase() && !authUser.roles.includes(admin)) {
            throw new ApiError(403, aclPermissionDenied, "No puede eliminar la imagen de otro usuario");
        }

        const { forumImagesService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const location = await this.getImageLocation({ id, clientTx });
            await forumImagesService.delete({ ...location, userId, imageId });
        });
    }

    private async getImageLocation({ id, clientTx }: GetForumPostParams<Transaction>): Promise<ForumPostImagesLocation> {
        const { forumPostsService, forumThreadsService } = this.dependencies;
        const { thread_id } = await forumPostsService.getById({ id, clientTx });
        await forumThreadsService.getById({ id: thread_id, clientTx, lock: true });
        const post = await forumPostsService.getById({ id, clientTx });
        return { postId: post.id };
    }

    private checkOwner({ authUser, post }: CheckForumPostOwnerParams): void {
        if (post.user_id !== authUser.id && !authUser.roles.includes(admin)) {
            throw new ApiError(403, aclPermissionDenied, "No puede modificar un post de otro usuario");
        }
    }
}
