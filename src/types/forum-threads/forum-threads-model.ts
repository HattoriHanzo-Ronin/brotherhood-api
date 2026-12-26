import type { UserIdentity } from "../users/users-mapper.js";
import type { ForumCategory } from "../forum-categories/forum-categories-model.js";
import type FORUM_THREAD_SORT from "../../config/forum.js";
import type { ForumPost } from "../forum-posts/forum-posts-model.js";

export type ForumThread = { id: string; category_id: ForumCategory["id"]; title: string; is_locked: boolean };
export type ForumThreadDetails = ForumThread & {
    author: UserIdentity | null;
    created_at: ForumPost["created_at"] | null;
    last_activity_at: ForumPost["created_at"] | null;
    post_count: number;
};
export type ForumThreadId = Pick<ForumThread, "id">;
export type ForumThreadData = Pick<ForumThread, "category_id" | "title" | "is_locked">;
export type UpdateForumThreadData = Partial<ForumThreadData>;
export type ForumThreadSort = typeof FORUM_THREAD_SORT[keyof typeof FORUM_THREAD_SORT];
export type ForumThreadsQuery = { category_id?: ForumCategory["id"]; search?: string; page: number; limit: number; sort: ForumThreadSort };
export type ForumThreadsPage = Pick<ForumThreadsQuery, "page" | "limit"> & { total: number; data: ForumThreadDetails[] };
export type ForumThreadTransaction<Transaction> = { clientTx: Transaction };
export type GetAllForumThreadsParams<Transaction> = ForumThreadTransaction<Transaction> & ForumThreadsQuery;
export type GetForumThreadParams<Transaction> = ForumThreadId & ForumThreadTransaction<Transaction> & { lock?: boolean };
export type CreateForumThreadParams<Transaction> = ForumThreadTransaction<Transaction> & { thread: ForumThreadData };
export type UpdateForumThreadParams<Transaction> = ForumThreadId & ForumThreadTransaction<Transaction> & { data: UpdateForumThreadData };
export type DeleteForumThreadParams<Transaction> = ForumThreadId & ForumThreadTransaction<Transaction>;
export type CountForumThreadsParams<Transaction> = ForumThreadTransaction<Transaction> & Pick<ForumThreadsQuery, "category_id" | "search">;
export type GetForumThreadDetailsParams<Transaction> = ForumThreadId & ForumThreadTransaction<Transaction>;
export type LockForumThreadsByCategoriesParams<Transaction> = ForumThreadTransaction<Transaction> & { categoryIds: ForumCategory["id"][] };
