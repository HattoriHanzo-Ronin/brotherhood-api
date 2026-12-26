import { once } from "node:events";
import { createServer } from "node:http";
import createConverterApp from "../../image-converter/src/app.js";
import ImagesController from "../../image-converter/src/controllers/images-controller.js";
import DefaultImageConverter from "../../image-converter/src/services/impl/default-image-converter.js";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Role } from "../../src/types/user-roles/user-roles-model.js";
import type { ForumGroup } from "../../src/types/forum-groups/forum-groups-model.js";
import type { ForumCategory } from "../../src/types/forum-categories/forum-categories-model.js";
import type { ForumThreadDetails } from "../../src/types/forum-threads/forum-threads-model.js";
import type { ForumPostDetails } from "../../src/types/forum-posts/forum-posts-model.js";
import createForumFixture from "../fixtures/forum.js";
import { PASSWORD, cookies, createAuthTestApp, json } from "../fixtures/auth-app.js";

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAACXBIWXMAAAABAAAAAQBPJcTWAAAAFUlEQVR4nGNgYPhHIhrVMKph2GoAAAvM/gFuVngMAAAAAElFTkSuQmCC", "base64");
const JPEG = Buffer.from("/9j/4AAQSkZJRgABAgAAAQABAAD//gAPTGF2YzYxLjMuMTAwAP/bAEMACAQEBAQEBQUFBQUFBgYGBgYGBgYGBgcHBwgICAcHBwYGBwcICAgICQkJCAgICAkJCgoKDAwLCw4ODhERFP/EAEwAAQEAAAAAAAAAAAAAAAAAAAAHAQEBAAAAAAAAAAAAAAAAAAAFBxABAAAAAAAAAAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIABAAEAMBIgACEQADEQD/2gAMAwEAAhEDEQA/AI4Av4t//9k=", "base64");
const TODAY = "2026-12-23T12:00:00Z";

describe("Forum HTTP", () => {
    const converter = createServer(createConverterApp({ imageController: new ImagesController({ imageConverter: new DefaultImageConverter() }) }));
    let converterOrigin: string;
    let app: Awaited<ReturnType<typeof createAuthTestApp>>;
    let forum: ReturnType<typeof createForumFixture>;
    let manager: string;
    let reader: string;
    let other: string;
    let admin: string;
    let scoped: string;
    let imageDirectory: string;

    async function login(username: string): Promise<string> {
        const response = await app.request("/auth", { method: "POST", ...json({ username, password: PASSWORD }) });
        expect(response.status).toBe(200);
        return cookies(response)[0];
    }

    async function createAccount({ username, roles, scope }: { username: string; roles: Role[]; scope?: Role[] }): Promise<string> {
        const response = await app.request("/users", {
            method: "POST", ...json({ username, password: PASSWORD, active: true, roles, scope }, admin)
        });
        expect(response.status).toBe(201);
        const user = await response.json();
        forum.state.authors.set(user.id, { id: user.id, username });
        return login(username);
    }

    async function structure(adminOnly = false): Promise<{ group: ForumGroup; category: ForumCategory }> {
        const response = await app.request("/forum-groups", { method: "POST", ...json({ name: "Community", position: 1 }, manager) });
        expect(response.status).toBe(201);
        const group: ForumGroup = await response.json();
        const categoryResponse = await app.request("/forum-categories", {
            method: "POST", ...json({ group_id: group.id, name: "General", position: 2, admin_only_threads: adminOnly }, manager)
        });
        expect(categoryResponse.status).toBe(201);
        return { group, category: await categoryResponse.json() };
    }

    async function thread(category_id: string, cookie = reader, title = "Discussion"): Promise<ForumThreadDetails> {
        const response = await app.request("/forum-threads", { method: "POST", ...json({ category_id, title, content: "Initial message" }, cookie) });
        expect(response.status).toBe(201);
        return response.json();
    }

    beforeAll(async () => {
        converter.listen(0, "127.0.0.1");
        await once(converter, "listening");
        const address = converter.address();
        if (!address || typeof address === "string") {
            throw new Error("Missing image converter test address");
        }

        converterOrigin = `http://127.0.0.1:${address.port}`;
    });

    afterAll(async () => {
        await new Promise<void>((resolve, reject) => {
            converter.close((error) => error ? reject(error) : resolve());
        });
    });

    beforeEach(async () => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(TODAY));
        imageDirectory = await mkdtemp(join(tmpdir(), "brotherhood-forum-"));
        forum = createForumFixture(imageDirectory, converterOrigin);
        app = await createAuthTestApp(undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, forum.controllers);
        admin = await login("admin");
        manager = await createAccount({ username: "forum-manager", roles: ["ADMIN", "FORUM"], scope: ["FORUM"] });
        reader = await createAccount({ username: "forum-reader", roles: ["FORUM"] });
        other = await createAccount({ username: "forum-other", roles: ["FORUM"] });
        scoped = await createAccount({ username: "forum-scoped", roles: ["ADMIN"], scope: ["FORUM"] });
    });

    afterEach(async () => {
        await app.close();
        await rm(imageDirectory, { recursive: true, force: true });
        vi.useRealTimers();
    });

    it("requires FORUM for every read and both ADMIN and FORUM for structure management", async () => {
        const cvz = await login("cvz");
        for (const [cookie, status] of [[undefined, 401], [admin, 403], [cvz, 403], [scoped, 403], [reader, 200], [manager, 200]] as const) {
            for (const path of ["/forum-groups", "/forum-categories", "/forum-threads"]) {
                expect((await app.request(path, json(undefined, cookie))).status).toBe(status);
            }

            for (const path of [`/forum-threads/${randomUUID()}`, `/forum-posts/${randomUUID()}`, `/forum-posts?thread_id=${randomUUID()}`]) {
                expect((await app.request(path, json(undefined, cookie))).status).toBe(status === 200 ? 404 : status);
            }

            const result = await app.request("/forum-groups", { method: "POST", ...json({ name: "Group", position: 0 }, cookie) });
            expect(result.status).toBe(cookie === manager ? 201 : status === 401 ? 401 : 403);
        }

        for (const root of ["forum-groups", "forum-categories", "forum-threads", "forum-posts"]) {
            expect((await app.request(`/${root}/unknown/nested`)).status).toBe(404);
        }
    });

    it("manages ordered groups and categories with uniqueness, partial updates and references", async () => {
        const { group, category } = await structure();
        const early = await (await app.request("/forum-groups", { method: "POST", ...json({ name: "First", position: -1 }, manager) })).json();
        expect(await (await app.request("/forum-groups", json(undefined, reader))).json()).toEqual([early, group]);
        for (const [path, body, code] of [
            ["/forum-groups", { name: group.name, position: 9 }, "FORUM_GROUP_NAME_ALREADY_EXISTS"],
            ["/forum-categories", { group_id: group.id, name: category.name, position: 3 }, "FORUM_CATEGORY_NAME_ALREADY_EXISTS"]
        ] as const) {
            const duplicate = await app.request(path, { method: "POST", ...json(body, manager) });
            expect(duplicate.status).toBe(409);
            expect(await duplicate.json()).toMatchObject({ code });
        }

        for (const method of ["PUT", "PATCH"]) {
            const renamed = await app.request(`/forum-groups/${group.id}`, { method, ...json({ name: "Updated" }, manager) });
            expect(await renamed.json()).toEqual({ ...group, name: "Updated" });
            const changed = await app.request(`/forum-categories/${category.id}`, { method, ...json({ description: "Details", admin_only_threads: true }, manager) });
            expect(await changed.json()).toEqual({ ...category, description: "Details", admin_only_threads: true });
        }

        const cleared = await app.request(`/forum-categories/${category.id}`, { method: "PATCH", ...json({ description: null }, manager) });
        expect((await cleared.json()).description).toBeNull();
        expect((await (await app.request(`/forum-categories?group_id=${early.id}`, json(undefined, reader))).json())).toEqual([]);
        for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
            const denied = await app.request(method === "POST" ? "/forum-categories" : `/forum-categories/${category.id}`, { method, ...json({ name: "Denied" }, reader) });
            expect(denied.status).toBe(403);
        }
    });

    it("creates threads and their single initial post atomically with the authenticated author", async () => {
        const { category } = await structure();
        const created = await thread(category.id.toUpperCase(), reader, "  A title  ");
        expect(created).toMatchObject({ title: "A title", category_id: category.id, is_locked: false, post_count: 1, created_at: new Date(TODAY).toISOString(), author: { username: "forum-reader" } });
        expect(created).not.toHaveProperty("content");
        const response = await app.request(`/forum-posts?thread_id=${created.id}`, json(undefined, other));
        const page = await response.json();
        expect(page).toMatchObject({ total: 1, page: 1, limit: 20, data: [{ thread_id: created.id, is_initial: true, content: "Initial message", updated_at: null }] });
        expect(page.data[0].author).toEqual(created.author);
        expect(page.data[0].user_id).toBe(created.author?.id);
        expect(forum.controls.locks).toContain(`category:${category.id}`);
        expect((await app.request(`/forum-threads/${created.id}`, json(undefined, other))).status).toBe(200);
    });

    it("reserves thread creation in restricted categories for administrators but allows replies", async () => {
        const { category } = await structure(true);
        const denied = await app.request("/forum-threads", { method: "POST", ...json({ category_id: category.id, title: "News", content: "Text" }, reader) });
        expect(denied.status).toBe(403);
        expect(await denied.json()).toMatchObject({ code: "FORUM_CATEGORY_ADMIN_ONLY" });
        expect(forum.state.threads.size).toBe(0);
        const created = await thread(category.id, manager);
        expect((await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "Reply" }, reader) })).status).toBe(201);
    });

    it("allows only administrators to close, reopen or move a thread and rejects new posts while closed", async () => {
        const { category } = await structure();
        const created = await thread(category.id);
        for (const data of [{ is_locked: true }, { category_id: category.id }]) {
            expect((await app.request(`/forum-threads/${created.id}`, { method: "PATCH", ...json(data, reader) })).status).toBe(403);
        }

        expect((await app.request(`/forum-threads/${created.id}`, { method: "PUT", ...json({ is_locked: true }, manager) })).status).toBe(200);
        for (const cookie of [reader, manager]) {
            const response = await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "Closed reply" }, cookie) });
            expect(response.status).toBe(409);
            expect(await response.json()).toMatchObject({ code: "FORUM_THREAD_LOCKED" });
        }

        expect((await app.request(`/forum-threads/${created.id}`, json(undefined, reader))).status).toBe(200);
        expect((await app.request(`/forum-threads/${created.id}`, { method: "PATCH", ...json({ is_locked: false }, manager) })).status).toBe(200);
        expect((await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "Open reply" }, reader) })).status).toBe(201);
        expect(forum.controls.locks).toContain(`thread:${created.id}`);
    });

    it("enforces ownership and moderation while preserving the initial post and immutable author fields", async () => {
        const { category } = await structure();
        const created = await thread(category.id);
        const initial = [...forum.state.posts.values()][0];
        for (const cookie of [other]) {
            expect((await app.request(`/forum-threads/${created.id}`, { method: "PATCH", ...json({ title: "Hijacked" }, cookie) })).status).toBe(403);
            expect((await app.request(`/forum-threads/${created.id}`, { method: "DELETE", ...json(undefined, cookie) })).status).toBe(403);
            expect((await app.request(`/forum-posts/${initial.id}`, { method: "PUT", ...json({ content: "Hijacked" }, cookie) })).status).toBe(403);
        }

        const rename = await app.request(`/forum-threads/${created.id}`, { method: "PUT", ...json({ title: "Owner edit" }, reader) });
        expect((await rename.json()).title).toBe("Owner edit");
        vi.setSystemTime(new Date("2026-12-23T12:01:00Z"));
        for (const cookie of [reader, manager]) {
            const edited = await app.request(`/forum-posts/${initial.id}`, { method: "PATCH", ...json({ content: "Corrected" }, cookie) });
            expect(await edited.json()).toMatchObject({ id: initial.id, content: "Corrected", user_id: initial.user_id, is_initial: true, created_at: initial.created_at.toISOString(), updated_at: new Date().toISOString() });
            const deleted = await app.request(`/forum-posts/${initial.id}`, { method: "DELETE", ...json(undefined, cookie) });
            expect(deleted.status).toBe(409);
            expect(await deleted.json()).toMatchObject({ code: "FORUM_INITIAL_POST_REQUIRED" });
        }

        const reply: ForumPostDetails = await (await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "Reply" }, reader) })).json();
        expect((await app.request(`/forum-posts/${reply.id}`, { method: "DELETE", ...json(undefined, other) })).status).toBe(403);
        expect((await app.request(`/forum-posts/${reply.id}`, { method: "PUT", ...json({ content: "Moderator edit" }, manager) })).status).toBe(200);
        expect((await app.request(`/forum-posts/${reply.id}`, { method: "DELETE", ...json(undefined, reader) })).status).toBe(200);
        expect((await app.request(`/forum-posts/${reply.id}`, json(undefined, manager))).status).toBe(404);
        expect((await app.request(`/forum-threads/${created.id}`, { method: "DELETE", ...json(undefined, reader) })).status).toBe(200);
        expect(forum.state.posts.size).toBe(0);
    });

    it("paginates by latest publication or creation date and keeps list totals on the same snapshot", async () => {
        const { category } = await structure();
        const first = await thread(category.id, reader, "First");
        vi.setSystemTime(new Date("2026-12-23T12:01:00Z"));
        const second = await thread(category.id, reader, "Second");
        vi.setSystemTime(new Date("2026-12-23T12:02:00Z"));
        await app.request("/forum-posts", { method: "POST", ...json({ thread_id: first.id, content: "Latest" }, other) });
        const latest = await (await app.request(`/forum-threads?category_id=${category.id}&limit=1`, json(undefined, reader))).json();
        expect(latest).toMatchObject({ total: 2, page: 1, limit: 1, data: [{ id: first.id, post_count: 2 }] });
        const byCreation = await (await app.request(`/forum-threads?sort=created_at&limit=1`, json(undefined, reader))).json();
        expect(byCreation.data[0].id).toBe(second.id);
        const replies = await (await app.request(`/forum-posts?thread_id=${first.id}&page=2&limit=1`, json(undefined, reader))).json();
        expect(replies).toMatchObject({ total: 2, page: 2, limit: 1, data: [{ content: "Latest", is_initial: false }] });
        forum.controls.afterThreadsRead = async () => { await thread(category.id, reader, "Concurrent"); };
        const snapshot = await (await app.request("/forum-threads", json(undefined, reader))).json();
        expect(snapshot.total).toBe(2);
        expect(snapshot.data).toHaveLength(2);
        forum.controls.afterThreadsRead = undefined;
        expect((await (await app.request("/forum-threads", json(undefined, reader))).json()).total).toBe(3);
    });

    it("searches titles across pages within the category and returns the filtered total", async () => {
        const { category, group } = await structure();
        const response = await app.request("/forum-categories", {
            method: "POST", ...json({ group_id: group.id, name: "Other", position: 3 }, manager)
        });
        expect(response.status).toBe(201);
        const otherCategory: ForumCategory = await response.json();

        const first = await thread(category.id, reader, "Guía de acción 100%_");
        vi.setSystemTime(new Date("2026-12-23T12:01:00Z"));
        const second = await thread(category.id, reader, "GUi\u0301A avanzada");
        vi.setSystemTime(new Date("2026-12-23T12:02:00Z"));
        await thread(category.id, reader, "Anuncio reciente");
        await thread(otherCategory.id, reader, "Guía externa");

        const path = `/forum-threads?category_id=${category.id}&limit=1`;
        const headers = json(undefined, reader);
        const query = encodeURIComponent("  GUIA  ");
        const firstPage = await app.request(`${path}&search=${query}`, headers);
        expect(firstPage.status).toBe(200);
        expect(await firstPage.json()).toMatchObject({ data: [{ id: second.id }], total: 2, page: 1, limit: 1 });
        const secondPage = await app.request(`${path}&search=${query}&page=2`, headers);
        expect(await secondPage.json()).toMatchObject({ data: [{ id: first.id }], total: 2, page: 2, limit: 1 });

        const literal = await app.request(`${path}&search=${encodeURIComponent("%_")}`, headers);
        expect(await literal.json()).toMatchObject({ data: [{ id: first.id }], total: 1 });
        const blank = await app.request(`${path}&search=%20`, headers);
        expect(await blank.json()).toMatchObject({ total: 3 });
        const empty = await app.request(`${path}&search=unknown`, headers);
        expect(await empty.json()).toEqual({ data: [], total: 0, page: 1, limit: 1 });
    });

    it("rolls back both thread and initial post when publication fails", async () => {
        const { category } = await structure();
        forum.controls.rejectPostWrites = true;
        const response = await app.request("/forum-threads", { method: "POST", ...json({ category_id: category.id, title: "Rollback", content: "Text" }, reader) });
        expect(response.status).toBe(500);
        expect(forum.state.threads.size).toBe(0);
        expect(forum.state.posts.size).toBe(0);
        forum.controls.rejectPostWrites = false;
        const created = await thread(category.id);
        expect(created.post_count).toBe(1);
    });

    it("rejects malformed, empty, forged and oversized requests, invalid origins and missing references", async () => {
        const { category } = await structure();
        const created = await thread(category.id);
        const initial = [...forum.state.posts.values()][0];
        for (const [path, method, data] of [
            ["/forum-groups", "POST", { name: " ", position: 0 }],
            [`/forum-categories/${category.id}`, "PATCH", {}],
            ["/forum-threads", "POST", { category_id: category.id, title: "Title", content: " " }],
            ["/forum-threads", "POST", { category_id: category.id, title: "Title", content: "Text", is_locked: true }],
            ["/forum-posts", "POST", { thread_id: created.id, content: "Text", is_initial: true }],
            ["/forum-posts", "POST", { thread_id: created.id, content: "Text", user_id: randomUUID() }],
            [`/forum-posts/${initial.id}`, "PUT", { content: "Text", thread_id: randomUUID() }],
            [`/forum-threads/${created.id}`, "PATCH", { title: null }]
        ] as const) {
            expect((await app.request(path, { method, ...json(data, manager) })).status).toBe(400);
        }

        for (const query of ["page=0", "page=1.5", "page[]=2", "limit=101", "sort=drop", "category_id=nope", "search[]=guia", "search=%00", `search=${"x".repeat(201)}`]) {
            expect((await app.request(`/forum-threads?${query}`, json(undefined, reader))).status).toBe(400);
        }

        for (const [path, data, code] of [
            ["/forum-categories", { group_id: randomUUID(), name: "Missing", position: 0 }, "FORUM_GROUP_NOT_FOUND"],
            ["/forum-threads", { category_id: randomUUID(), title: "Missing", content: "Text" }, "FORUM_CATEGORY_NOT_FOUND"],
            ["/forum-posts", { thread_id: randomUUID(), content: "Text" }, "FORUM_THREAD_NOT_FOUND"]
        ] as const) {
            const response = await app.request(path, { method: "POST", ...json(data, manager) });
            expect(response.status).toBe(404);
            expect(await response.json()).toMatchObject({ code });
        }

        const foreign = await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "Text" }, reader), headers: { ...json(undefined, reader).headers, Origin: "https://foreign.example" } });
        expect(foreign.status).toBe(403);
        const oversized = await app.request("/forum-posts", { method: "POST", ...json({ thread_id: created.id, content: "x".repeat(20_000) }, reader) });
        expect(oversized.status).toBe(413);
    });

    it("converts uploads from forum members to WebP and checks ownership when deleting", async () => {
        const { category } = await structure();
        await thread(category.id);
        const [post] = forum.state.posts.values();
        const path = `/forum-posts/${post.id}/images`;
        const assets: { userId: string; imageId: string }[] = [];
        for (const [type, bytes] of [["image/png", PNG], ["image/jpeg", JPEG]] as const) {
            const response = await app.request(path, { method: "POST", headers: { Cookie: other, "Content-Type": type }, body: new Uint8Array(bytes) });
            expect(response.status).toBe(201);
            const image = await response.json();
            expect(image.userId).not.toBe(post.user_id);
            const saved = await readFile(join(imageDirectory, post.id, image.userId, image.imageId));
            expect(saved.toString("ascii", 0, 4)).toBe("RIFF");
            expect(saved.toString("ascii", 8, 12)).toBe("WEBP");
            assets.push(image);
        }

        const listed = await app.request(path, json(undefined, reader));
        expect(await listed.json()).toEqual(expect.arrayContaining(assets));
        const [image, second] = assets;
        const imagePath = `${path}/${image.userId}/${image.imageId}`;
        const view = await app.request(imagePath, { headers: { Cookie: reader } });
        expect(view.status).toBe(200);
        expect(view.headers.get("content-type")).toBe("image/webp");
        expect(view.headers.get("cache-control")).toBe("no-store");
        expect((await app.request(imagePath)).status).toBe(401);
        expect((await app.request(imagePath, { method: "DELETE", headers: { Cookie: reader } })).status).toBe(403);
        expect((await app.request(imagePath, { method: "DELETE", headers: { Cookie: other } })).status).toBe(204);
        expect((await app.request(imagePath, { headers: { Cookie: other } })).status).toBe(404);
        expect((await app.request(`${path}/${second.userId}/${second.imageId}`, { method: "DELETE", headers: { Cookie: manager } })).status).toBe(204);
    });

    it("stores a validated WebP upload byte for byte", async () => {
        const { category } = await structure();
        await thread(category.id);
        const [post] = forum.state.posts.values();
        const bytes = Buffer.from("UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA", "base64");
        const response = await app.request(`/forum-posts/${post.id}/images`, {
            method: "POST", headers: { Cookie: reader, "Content-Type": "image/webp" }, body: new Uint8Array(bytes)
        });
        expect(response.status).toBe(201);
        const { userId, imageId } = await response.json();
        const saved = await app.request(`/forum-posts/${post.id}/images/${userId}/${imageId}`, json(undefined, reader));
        expect(saved.status).toBe(200);
        expect(Buffer.from(await saved.arrayBuffer())).toEqual(bytes);
    });

    it("rejects unsupported, invalid and oversized images and preserves attachments when moving a thread", async () => {
        const { group, category } = await structure();
        const created = await thread(category.id);
        const [post] = forum.state.posts.values();
        const path = `/forum-posts/${post.id}/images`;
        for (const [contentType, bytes, status] of [
            ["video/mp4", PNG, 415], ["image/png", JPEG, 400], ["image/webp", PNG, 400], ["image/png", PNG.subarray(0, 10), 422],
            ["image/png", Buffer.alloc(5 * 1024 * 1024 + 1), 413]
        ] as const) {
            const invalid = await app.request(path, { method: "POST", headers: { Cookie: reader, "Content-Type": contentType }, body: new Uint8Array(bytes) });
            expect(invalid.status).toBe(status);
        }

        const forbidden = await app.request(path, { method: "POST", headers: { Cookie: admin, "Content-Type": "image/png" }, body: new Uint8Array(PNG) });
        expect(forbidden.status).toBe(403);
        const upload = await app.request(path, { method: "POST", headers: { Cookie: reader, "Content-Type": "image/png" }, body: new Uint8Array(PNG) });
        expect(upload.status).toBe(201);
        const { imageId, userId } = await upload.json();
        const destination = await app.request("/forum-categories", {
            method: "POST", ...json({ group_id: group.id, name: "Destination", position: 5 }, manager)
        });
        expect(destination.status).toBe(201);
        const { id: categoryId } = await destination.json();
        const moved = await app.request(`/forum-threads/${created.id}`, { method: "PATCH", ...json({ category_id: categoryId }, manager) });
        expect(moved.status).toBe(200);
        const storedPath = join(imageDirectory, post.id, userId, imageId);
        await expect(readFile(storedPath)).resolves.toBeInstanceOf(Buffer);
        expect((await app.request(`${path}/${userId}/${imageId}`, json(undefined, reader))).status).toBe(200);
        expect((await app.request(`/forum-groups/${group.id}`, { method: "DELETE", ...json(undefined, manager) })).status).toBe(200);
        await expect(stat(join(imageDirectory, post.id))).rejects.toMatchObject({ code: "ENOENT" });
    });

    it.each(["post", "thread", "category"] as const)("removes the post image directory when deleting its %s", async (entity) => {
        const { category } = await structure();
        const created = await thread(category.id);
        const reply = await app.request("/forum-posts", {
            method: "POST", ...json({ thread_id: created.id, content: "With an attachment" }, reader)
        });
        expect(reply.status).toBe(201);
        const { id } = await reply.json();
        const response = await app.request(`/forum-posts/${id}/images`, {
            method: "POST", headers: { Cookie: other, "Content-Type": "image/png" }, body: new Uint8Array(PNG)
        });
        expect(response.status).toBe(201);
        const directory = join(imageDirectory, id);
        await expect(stat(directory)).resolves.toBeDefined();
        const paths = { post: `/forum-posts/${id}`, thread: `/forum-threads/${created.id}`, category: `/forum-categories/${category.id}` };
        expect((await app.request(paths[entity], { method: "DELETE", ...json(undefined, manager) })).status).toBe(200);
        await expect(stat(directory)).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("cascades group deletion through categories, threads and posts", async () => {
        const { group, category } = await structure();
        const created = await thread(category.id);
        const response = await app.request(`/forum-groups/${group.id}`, { method: "DELETE", ...json(undefined, manager) });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ id: group.id });
        expect(forum.state.categories.size).toBe(0);
        expect(forum.state.threads.size).toBe(0);
        expect(forum.state.posts.size).toBe(0);
        expect((await app.request(`/forum-threads/${created.id}`, json(undefined, reader))).status).toBe(404);
    });
});
