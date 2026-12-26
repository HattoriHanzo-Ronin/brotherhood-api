import type ForumCategoriesFacade from "../forum-categories-facade.js";
import type { ForumCategoriesFacadeDependencies } from "../../types/forum-categories/default-forum-categories-facade.js";
import type { ForumCategoryId, ForumCategoriesQuery } from "../../types/forum-categories/forum-categories-model.js";
import type { CreateForumCategoryFacadeParams, UpdateForumCategoryFacadeParams } from "../../types/forum-categories/forum-categories-facade.js";

/**
 * Default forum categories facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumCategoriesFacade<Transaction> implements ForumCategoriesFacade {
    constructor(private readonly dependencies: ForumCategoriesFacadeDependencies<Transaction>) {}

    getAll(params: ForumCategoriesQuery) {
        const { forumCategoriesService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumCategoriesService.getAll({ clientTx, ...params }));
    }

    getById({ id }: ForumCategoryId) {
        const { forumCategoriesService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumCategoriesService.getById({ id, clientTx }));
    }

    create({ category }: CreateForumCategoryFacadeParams) {
        const { forumCategoriesService, tx } = this.dependencies;
        return tx((clientTx) => forumCategoriesService.create({ category, clientTx }));
    }

    update({ id, data }: UpdateForumCategoryFacadeParams) {
        const { forumCategoriesService, tx } = this.dependencies;
        return tx((clientTx) => forumCategoriesService.update({ id, data, clientTx }));
    }

    async delete({ id }: ForumCategoryId) {
        const { forumCategoriesService, forumThreadsService, forumPostsService, forumImagesService, tx } = this.dependencies;
        const { deleted, postIds } = await tx(async (clientTx) => {
            const category = await forumCategoriesService.getById({ id, clientTx, lock: true });
            const threads = await forumThreadsService.lockByCategories({ categoryIds: [category.id], clientTx });
            const posts = await forumPostsService.getIdsByThreads({ threadIds: threads.map(({ id }) => id), clientTx });
            const deleted = await forumCategoriesService.delete({ id: category.id, clientTx });
            return { deleted, postIds: posts.map(({ id }) => id) };
        });
        await forumImagesService.cleanup({ postIds });
        return deleted;
    }
}
