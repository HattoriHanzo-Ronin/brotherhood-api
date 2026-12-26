import type ForumGroupsFacade from "../forum-groups-facade.js";
import type { ForumGroupsFacadeDependencies } from "../../types/forum-groups/default-forum-groups-facade.js";
import type { ForumGroupId } from "../../types/forum-groups/forum-groups-model.js";
import type { CreateForumGroupFacadeParams, UpdateForumGroupFacadeParams } from "../../types/forum-groups/forum-groups-facade.js";

/**
 * Default forum groups facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumGroupsFacade<Transaction> implements ForumGroupsFacade {
    constructor(private readonly dependencies: ForumGroupsFacadeDependencies<Transaction>) {}

    getAll() {
        const { forumGroupsService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumGroupsService.getAll({ clientTx }));
    }

    getById({ id }: ForumGroupId) {
        const { forumGroupsService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => forumGroupsService.getById({ id, clientTx }));
    }

    create({ group }: CreateForumGroupFacadeParams) {
        const { forumGroupsService, tx } = this.dependencies;
        return tx((clientTx) => forumGroupsService.create({ group, clientTx }));
    }

    update({ id, data }: UpdateForumGroupFacadeParams) {
        const { forumGroupsService, tx } = this.dependencies;
        return tx((clientTx) => forumGroupsService.update({ id, data, clientTx }));
    }

    async delete({ id }: ForumGroupId) {
        const { forumGroupsService, forumCategoriesService, forumThreadsService, forumPostsService, forumImagesService, tx } = this.dependencies;
        const { deleted, postIds } = await tx(async (clientTx) => {
            const group = await forumGroupsService.getById({ id, clientTx, lock: true });
            const categories = await forumCategoriesService.getAll({ group_id: group.id, clientTx, lock: true });
            const threads = await forumThreadsService.lockByCategories({ categoryIds: categories.map(({ id }) => id), clientTx });
            const posts = await forumPostsService.getIdsByThreads({ threadIds: threads.map(({ id }) => id), clientTx });
            const deleted = await forumGroupsService.delete({ id: group.id, clientTx });
            return { deleted, postIds: posts.map(({ id }) => id) };
        });
        await forumImagesService.cleanup({ postIds });
        return deleted;
    }
}
