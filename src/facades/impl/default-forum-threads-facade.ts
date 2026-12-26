import type ForumThreadsFacade from "../forum-threads-facade.js";
import type { ForumThreadsFacadeDependencies } from "../../types/forum-threads/default-forum-threads-facade.js";
import type { ForumThreadId, ForumThreadsQuery } from "../../types/forum-threads/forum-threads-model.js";
import type { CheckForumThreadOwnerParams, CreateForumThreadFacadeParams, DeleteForumThreadFacadeParams, UpdateForumThreadFacadeParams } from "../../types/forum-threads/forum-threads-facade.js";
import { USER_ROLE } from "../../config/constants.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

const { admin } = USER_ROLE;
const { aclPermissionDenied, forumCategoryAdminOnly } = API_ERROR;

/**
 * Default forum threads facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumThreadsFacade<Transaction> implements ForumThreadsFacade {
    constructor(private readonly dependencies: ForumThreadsFacadeDependencies<Transaction>) {}

    getAll({ category_id, search, page, limit, sort }: ForumThreadsQuery) {
        const { forumThreadsService, forumCategoriesService, readSnapshot } = this.dependencies;
        return readSnapshot(async (clientTx) => {
            if (category_id) {
                await forumCategoriesService.getById({ id: category_id, clientTx });
            }

            const data = await forumThreadsService.getAll({ category_id, search, page, limit, sort, clientTx });
            const total = await forumThreadsService.count({ category_id, search, clientTx });
            return { data, total, page, limit };
        });
    }

    getById({ id }: ForumThreadId) {
        const { forumThreadsService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumThreadsService.getDetails({ id, clientTx }));
    }

    create({ authUser, thread: { category_id, title, content } }: CreateForumThreadFacadeParams) {
        const { forumThreadsService, forumCategoriesService, forumPostsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const category = await forumCategoriesService.getById({ id: category_id, clientTx, lock: true });
            if (category.admin_only_threads && !authUser.roles.includes(admin)) {
                throw new ApiError(403, forumCategoryAdminOnly, "Solo los administradores pueden crear hilos en esta categoría");
            }

            const { id } = await forumThreadsService.create({ thread: { category_id: category.id, title, is_locked: false }, clientTx });
            await forumPostsService.create({ post: { thread_id: id, user_id: authUser.id, content, is_initial: true }, clientTx });
            return forumThreadsService.getDetails({ id, clientTx });
        });
    }

    update({ authUser, id, data }: UpdateForumThreadFacadeParams) {
        const { forumThreadsService, forumCategoriesService, forumPostsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            await forumThreadsService.getById({ id, clientTx, lock: true });
            const initialPost = await forumPostsService.getInitial({ thread_id: id, clientTx });
            this.checkOwner({ authUser, initialPost });
            if ((data.is_locked !== undefined || data.category_id !== undefined) && !authUser.roles.includes(admin)) {
                throw new ApiError(403, aclPermissionDenied, "Solo los administradores pueden moderar hilos");
            }

            const category = data.category_id === undefined
                ? undefined
                : await forumCategoriesService.getById({ id: data.category_id, clientTx });
            await forumThreadsService.update({ id, data: category ? { ...data, category_id: category.id } : data, clientTx });
            return forumThreadsService.getDetails({ id, clientTx });
        });
    }

    async delete({ authUser, id }: DeleteForumThreadFacadeParams) {
        const { forumThreadsService, forumPostsService, forumImagesService, tx } = this.dependencies;
        const { deleted, postIds } = await tx(async (clientTx) => {
            const thread = await forumThreadsService.getById({ id, clientTx, lock: true });
            const initialPost = await forumPostsService.getInitial({ thread_id: thread.id, clientTx });
            this.checkOwner({ authUser, initialPost });
            const posts = await forumPostsService.getIdsByThreads({ threadIds: [thread.id], clientTx });
            const deleted = await forumThreadsService.delete({ id: thread.id, clientTx });
            return { deleted, postIds: posts.map(({ id }) => id) };
        });
        await forumImagesService.cleanup({ postIds });
        return deleted;
    }

    private checkOwner({ authUser, initialPost }: CheckForumThreadOwnerParams): void {
        if (initialPost.user_id !== authUser.id && !authUser.roles.includes(admin)) {
            throw new ApiError(403, aclPermissionDenied, "No puede modificar un hilo de otro usuario");
        }
    }
}
