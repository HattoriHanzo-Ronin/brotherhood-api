import { beforeEach, describe, expect, it } from "vitest";
import type { VerifiedAccessToken } from "../../src/types/auth/auth-facade.js";
import createForumFixture from "../fixtures/forum.js";

const OWNER: VerifiedAccessToken = { id: "f79a9c7d-b800-437c-ab88-1a71425f3e45", roles: ["FORUM"], iat: 0, exp: 9999999999 };
const MODERATOR: VerifiedAccessToken = { id: "98183003-ed6b-4acd-aeed-e446f4826db8", roles: ["ADMIN", "FORUM"], iat: 0, exp: 9999999999 };

describe("Forum transaction rules", () => {
    let forum: ReturnType<typeof createForumFixture>;

    beforeEach(() => {
        forum = createForumFixture();
        forum.state.authors.set(OWNER.id, { id: OWNER.id, username: "Owner" });
        forum.state.authors.set(MODERATOR.id, { id: MODERATOR.id, username: "Moderator" });
    });

    async function thread() {
        const group = await forum.forumGroupsFacade.create({ group: { name: "Community", position: 0 } });
        const category = await forum.forumCategoriesFacade.create({ category: { group_id: group.id, name: "General", description: null, position: 0, admin_only_threads: false } });
        return forum.forumThreadsFacade.create({ authUser: OWNER, thread: { category_id: category.id, title: "Discussion", content: "Initial" } });
    }

    it("locks the thread before publication and rejects a reply serialized after closure", async () => {
        const created = await thread();
        forum.controls.locks.length = 0;
        const results = await Promise.allSettled([
            forum.forumThreadsFacade.update({ authUser: MODERATOR, id: created.id, data: { is_locked: true } }),
            forum.forumPostsFacade.create({ authUser: OWNER, post: { thread_id: created.id, content: "Late reply" } })
        ]);
        expect(results[0].status).toBe("fulfilled");
        expect(results[1]).toMatchObject({ status: "rejected", reason: { status: 409, code: "FORUM_THREAD_LOCKED" } });
        expect(forum.controls.locks).toEqual([`thread:${created.id}`, `thread:${created.id}`]);
        expect(forum.state.posts.size).toBe(1);
    });

    it("retains content after author deletion and reserves moderation of orphaned content for administrators", async () => {
        const created = await thread();
        const [initial] = forum.state.posts.values();
        forum.state.authors.delete(OWNER.id);
        forum.state.posts.set(initial.id, { ...initial, user_id: null });
        const post = await forum.forumPostsFacade.getById({ id: initial.id });
        expect(post.user_id).toBeNull();
        expect(post.author).toBeNull();
        expect(post.content).toBe("Initial");
        expect((await forum.forumThreadsFacade.getById(created)).author).toBeNull();
        await expect(forum.forumPostsFacade.update({ authUser: OWNER, id: initial.id, data: { content: "Reclaimed" } })).rejects.toMatchObject({ status: 403 });
        await expect(forum.forumThreadsFacade.update({ authUser: OWNER, id: created.id, data: { title: "Reclaimed" } })).rejects.toMatchObject({ status: 403 });
        const updated = await forum.forumPostsFacade.update({ authUser: MODERATOR, id: initial.id, data: { content: "Moderated" } });
        expect(updated).toMatchObject({ user_id: null, content: "Moderated", is_initial: true });
        await expect(forum.forumThreadsFacade.delete({ authUser: MODERATOR, id: created.id })).resolves.toEqual({ id: created.id });
        expect(forum.state.posts.size).toBe(0);
    });
});
