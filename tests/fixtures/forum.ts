import DefaultImageConversionService from "../../src/services/impl/default-image-conversion-service.js";
import { vi } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import DefaultForumImagesService from "../../src/services/impl/default-forum-images-service.js";
import type { UserIdentity } from "../../src/types/users/users-mapper.js";
import { randomUUID } from "node:crypto";
import { DatabaseError } from "pg-protocol";
import ForumGroupsController from "../../src/controllers/forum-groups-controller.js";
import ForumCategoriesController from "../../src/controllers/forum-categories-controller.js";
import ForumThreadsController from "../../src/controllers/forum-threads-controller.js";
import ForumPostsController from "../../src/controllers/forum-posts-controller.js";
import DefaultForumGroupsFacade from "../../src/facades/impl/default-forum-groups-facade.js";
import DefaultForumCategoriesFacade from "../../src/facades/impl/default-forum-categories-facade.js";
import DefaultForumThreadsFacade from "../../src/facades/impl/default-forum-threads-facade.js";
import DefaultForumPostsFacade from "../../src/facades/impl/default-forum-posts-facade.js";
import DefaultForumGroupsService from "../../src/services/impl/default-forum-groups-service.js";
import DefaultForumCategoriesService from "../../src/services/impl/default-forum-categories-service.js";
import DefaultForumThreadsService from "../../src/services/impl/default-forum-threads-service.js";
import DefaultForumPostsService from "../../src/services/impl/default-forum-posts-service.js";
import type { ForumGroup } from "../../src/types/forum-groups/forum-groups-model.js";
import type { ForumCategory } from "../../src/types/forum-categories/forum-categories-model.js";
import type { ForumThread, ForumThreadDetails } from "../../src/types/forum-threads/forum-threads-model.js";
import type { ForumPost, ForumPostDetails } from "../../src/types/forum-posts/forum-posts-model.js";
import PostgresErrors from "../../src/utils/error/postgres/postgres-errors.js";

vi.mock("../../src/utils/logger/logger.js", () => {
    return { default: { getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }) } };
});

type ForumTransaction = {
    groups: Map<string, ForumGroup>;
    categories: Map<string, ForumCategory>;
    threads: Map<string, ForumThread>;
    posts: Map<string, ForumPost>;
    authors: Map<string, UserIdentity>;
};

export default function createForumFixture(imageDirectory = join(tmpdir(), randomUUID()), converterOrigin = "http://127.0.0.1:8001") {
    const forumImagesService = new DefaultForumImagesService({
        imageDirectory,
        imageConversionService: new DefaultImageConversionService({
            converterOrigin, invalidImageError: { apiError: "FORUM_IMAGE_INVALID", message: "No se pudo convertir la imagen" }
        })
    });
    let state: ForumTransaction = { groups: new Map(), categories: new Map(), threads: new Map(), posts: new Map(), authors: new Map() };
    const controls: { rejectPostWrites: boolean; afterThreadsRead?: () => Promise<void>; locks: string[] } = { rejectPostWrites: false, locks: [] };
    let pendingTransaction = Promise.resolve();
    function tx<Result>(callback: (clientTx: ForumTransaction) => Result | Promise<Result>): Promise<Result> {
        const transaction = pendingTransaction.then(async () => {
            const clientTx: ForumTransaction = {
                groups: new Map(state.groups), categories: new Map(state.categories), threads: new Map(state.threads),
                posts: new Map(state.posts), authors: new Map(state.authors)
            };
            const result = await callback(clientTx);
            state = clientTx;
            return result;
        });
        pendingTransaction = transaction.then(() => undefined, () => undefined);
        return transaction;
    }

    function readSnapshot<Result>(callback: (clientTx: ForumTransaction) => Promise<Result>): Promise<Result> {
        return callback(state);
    }

    function constraint(code: string, name: string): never {
        throw Object.assign(new DatabaseError("Forum constraint", 0, "error"), { code, constraint: name });
    }

    function postDetails(post: ForumPost, { authors }: ForumTransaction): ForumPostDetails {
        return { ...post, author: post.user_id ? authors.get(post.user_id) ?? null : null };
    }

    function matchesThread({ category_id, title }: ForumThread, categoryId?: string, search?: string): boolean {
        const normalize = (value: string): string => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return (!categoryId || category_id === categoryId.toLowerCase()) && (!search || normalize(title).includes(normalize(search)));
    }

    function threadDetails(thread: ForumThread, { posts, authors }: ForumTransaction): ForumThreadDetails {
        const threadPosts = [...posts.values()].filter(({ thread_id }) => thread_id === thread.id);
        const initial = threadPosts.find(({ is_initial }) => is_initial);
        const last = threadPosts.toSorted(({ created_at: firstCreatedAt }, { created_at: secondCreatedAt }) => secondCreatedAt.getTime() - firstCreatedAt.getTime())[0];
        return {
            ...thread, author: initial?.user_id ? authors.get(initial.user_id) ?? null : null,
            created_at: initial?.created_at ?? null, last_activity_at: last?.created_at ?? null, post_count: threadPosts.length
        };
    }

    function deleteThread(id: string, { threads, posts }: ForumTransaction): void {
        threads.delete(id);
        for (const { id: postId, thread_id } of posts.values()) {
            if (thread_id === id) {
                posts.delete(postId);
            }
        }
    }

    function deleteCategory(id: string, clientTx: ForumTransaction): void {
        clientTx.categories.delete(id);
        for (const thread of clientTx.threads.values()) {
            if (thread.category_id === id) {
                deleteThread(thread.id, clientTx);
            }
        }
    }

    const forumGroupsService = new DefaultForumGroupsService<ForumTransaction>({
        entityError: PostgresErrors.forumGroups,
        forumGroupsModel: {
            async getAll({ clientTx }) {
                return [...clientTx.groups.values()].sort(({ position: firstPosition, name: firstName }, { position: secondPosition, name: secondName }) => firstPosition - secondPosition || firstName.localeCompare(secondName));
            },
            async getById({ id, clientTx }) { return clientTx.groups.get(id.toLowerCase()) ?? null; },
            async insert({ group, clientTx }) {
                if ([...clientTx.groups.values()].some(({ name }) => name === group.name)) {
                    constraint("23505", "forum_groups_name_key");
                }

                const saved = { id: randomUUID(), ...group };
                clientTx.groups.set(saved.id, saved);
                return saved;
            },
            async update({ id, data, clientTx }) {
                const current = clientTx.groups.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                if ([...clientTx.groups.values()].some(({ id, name }) => id !== current.id && name === data.name)) {
                    constraint("23505", "forum_groups_name_key");
                }

                const saved = { ...current, ...data };
                clientTx.groups.set(current.id, saved);
                return saved;
            },
            async delete({ id, clientTx }) {
                const current = clientTx.groups.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                clientTx.groups.delete(current.id);
                for (const category of clientTx.categories.values()) {
                    if (category.group_id === current.id) {
                        deleteCategory(category.id, clientTx);
                    }
                }

                return { id: current.id };
            }
        }
    });
    const forumCategoriesService = new DefaultForumCategoriesService<ForumTransaction>({
        entityError: PostgresErrors.forumCategories,
        forumCategoriesModel: {
            async getAll({ clientTx, group_id }) {
                return [...clientTx.categories.values()].filter(({ group_id: categoryGroupId }) => !group_id || categoryGroupId === group_id.toLowerCase())
                    .sort(({ position: firstPosition, name: firstName }, { position: secondPosition, name: secondName }) => firstPosition - secondPosition || firstName.localeCompare(secondName));
            },
            async getById({ id, clientTx, lock }) {
                if (lock) {
                    controls.locks.push(`category:${id.toLowerCase()}`);
                }

                return clientTx.categories.get(id.toLowerCase()) ?? null;
            },
            async insert({ category, clientTx }) {
                const group_id = category.group_id.toLowerCase();
                if (!clientTx.groups.has(group_id)) {
                    constraint("23503", "forum_categories_group_id_fkey");
                }

                if ([...clientTx.categories.values()].some(({ group_id: currentGroupId, name }) => currentGroupId === group_id && name === category.name)) {
                    constraint("23505", "forum_categories_group_id_name_key");
                }

                const saved = { id: randomUUID(), ...category, group_id };
                clientTx.categories.set(saved.id, saved);
                return saved;
            },
            async update({ id, data, clientTx }) {
                const current = clientTx.categories.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                const saved = { ...current, ...data, group_id: data.group_id?.toLowerCase() ?? current.group_id };
                if (!clientTx.groups.has(saved.group_id)) {
                    constraint("23503", "forum_categories_group_id_fkey");
                }

                if ([...clientTx.categories.values()].some(({ id, group_id, name }) => id !== current.id && group_id === saved.group_id && name === saved.name)) {
                    constraint("23505", "forum_categories_group_id_name_key");
                }

                clientTx.categories.set(current.id, saved);
                return saved;
            },
            async delete({ id, clientTx }) {
                const current = clientTx.categories.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                deleteCategory(current.id, clientTx);
                return { id: current.id };
            }
        }
    });
    const forumThreadsService = new DefaultForumThreadsService<ForumTransaction>({
        entityError: PostgresErrors.forumThreads,
        forumThreadsModel: {
            async lockByCategories({ clientTx, categoryIds }) {
                return [...clientTx.threads.values()].filter(({ category_id }) => categoryIds.includes(category_id)).map(({ id }) => ({ id }));
            },
            async getAll({ clientTx, category_id, search, sort, page, limit }) {
                const threads = [...clientTx.threads.values()].filter((thread) => matchesThread(thread, category_id, search))
                    .map((thread) => threadDetails(thread, clientTx)).sort((first, second) => {
                        const field = sort === "created_at" ? "created_at" : "last_activity_at";
                        return (second[field]?.getTime() ?? 0) - (first[field]?.getTime() ?? 0) || second.id.localeCompare(first.id);
                    }).slice((page - 1) * limit, page * limit);
                await controls.afterThreadsRead?.();
                return threads;
            },
            async count({ clientTx, category_id, search }) {
                return [...clientTx.threads.values()].filter((thread) => matchesThread(thread, category_id, search)).length;
            },
            async getById({ id, clientTx, lock }) {
                if (lock) {
                    controls.locks.push(`thread:${id.toLowerCase()}`);
                }

                return clientTx.threads.get(id.toLowerCase()) ?? null;
            },
            async getDetails({ id, clientTx }) {
                const thread = clientTx.threads.get(id.toLowerCase());
                return thread ? threadDetails(thread, clientTx) : null;
            },
            async insert({ thread, clientTx }) {
                const category_id = thread.category_id.toLowerCase();
                if (!clientTx.categories.has(category_id)) {
                    constraint("23503", "forum_threads_category_id_fkey");
                }

                const saved = { id: randomUUID(), ...thread, category_id };
                clientTx.threads.set(saved.id, saved);
                return saved;
            },
            async update({ id, data, clientTx }) {
                const current = clientTx.threads.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                const saved = { ...current, ...data, category_id: data.category_id?.toLowerCase() ?? current.category_id };
                clientTx.threads.set(current.id, saved);
                return saved;
            },
            async delete({ id, clientTx }) {
                const current = clientTx.threads.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                deleteThread(current.id, clientTx);
                return { id: current.id };
            }
        }
    });
    const forumPostsService = new DefaultForumPostsService<ForumTransaction>({
        entityError: PostgresErrors.forumPosts,
        forumPostsModel: {
            async getIdsByThreads({ clientTx, threadIds }) {
                return [...clientTx.posts.values()].filter(({ thread_id }) => threadIds.includes(thread_id)).map(({ id }) => ({ id }));
            },
            async getAll({ clientTx, thread_id, page, limit }) {
                return [...clientTx.posts.values()].filter(({ thread_id: postThreadId }) => postThreadId === thread_id.toLowerCase())
                    .sort((first, second) => Number(second.is_initial) - Number(first.is_initial) || first.created_at.getTime() - second.created_at.getTime() || first.id.localeCompare(second.id))
                    .slice((page - 1) * limit, page * limit).map((post) => postDetails(post, clientTx));
            },
            async count({ clientTx, thread_id }) {
                return [...clientTx.posts.values()].filter(({ thread_id: postThreadId }) => postThreadId === thread_id.toLowerCase()).length;
            },
            async getById({ id, clientTx }) {
                const post = clientTx.posts.get(id.toLowerCase());
                return post ? postDetails(post, clientTx) : null;
            },
            async getInitial({ thread_id, clientTx }) {
                const post = [...clientTx.posts.values()].find(({ thread_id: postThreadId, is_initial }) => postThreadId === thread_id.toLowerCase() && is_initial);
                return post ? postDetails(post, clientTx) : null;
            },
            async insert({ post, clientTx }) {
                if (controls.rejectPostWrites) {
                    throw new Error("Post write failed");
                }

                const thread_id = post.thread_id.toLowerCase();
                if (!clientTx.threads.has(thread_id)) {
                    constraint("23503", "forum_posts_thread_id_fkey");
                }

                if (post.user_id && !clientTx.authors.has(post.user_id)) {
                    constraint("23503", "forum_posts_user_id_fkey");
                }

                if (post.is_initial && [...clientTx.posts.values()].some(({ thread_id: existingThreadId, is_initial }) => existingThreadId === thread_id && is_initial)) {
                    constraint("23505", "forum_posts_thread_id_initial_idx");
                }

                const saved = { id: randomUUID(), ...post, thread_id, created_at: new Date(), updated_at: null };
                clientTx.posts.set(saved.id, saved);
                return postDetails(saved, clientTx);
            },
            async update({ id, data, clientTx }) {
                const current = clientTx.posts.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                const saved = { ...current, ...data, updated_at: new Date() };
                clientTx.posts.set(current.id, saved);
                return postDetails(saved, clientTx);
            },
            async delete({ id, clientTx }) {
                const current = clientTx.posts.get(id.toLowerCase());
                if (!current) {
                    return null;
                }

                clientTx.posts.delete(current.id);
                return { id: current.id };
            }
        }
    });
    const forumGroupsFacade = new DefaultForumGroupsFacade({ forumGroupsService, forumImagesService, forumCategoriesService, forumThreadsService, forumPostsService, readSnapshot, tx });
    const forumCategoriesFacade = new DefaultForumCategoriesFacade({ forumCategoriesService, forumThreadsService, forumPostsService, forumImagesService, readSnapshot, tx });
    const forumThreadsFacade = new DefaultForumThreadsFacade({ forumThreadsService, forumImagesService, forumCategoriesService, forumPostsService, readSnapshot, tx });
    const forumPostsFacade = new DefaultForumPostsFacade({ forumPostsService, forumImagesService, forumThreadsService, readSnapshot, tx });
    return {
        controls, forumGroupsFacade, forumCategoriesFacade, forumThreadsFacade, forumPostsFacade,
        get state() { return state; },
        controllers: {
            forumGroupsController: new ForumGroupsController({ forumGroupsFacade }),
            forumCategoriesController: new ForumCategoriesController({ forumCategoriesFacade }),
            forumThreadsController: new ForumThreadsController({ forumThreadsFacade }),
            forumPostsController: new ForumPostsController({ forumPostsFacade })
        }
    };
}
