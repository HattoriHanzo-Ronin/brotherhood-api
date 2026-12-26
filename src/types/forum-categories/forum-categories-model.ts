import type { ForumGroup } from "../forum-groups/forum-groups-model.js";

export type ForumCategory = { id: string; group_id: ForumGroup["id"]; name: string; description: string | null; position: number; admin_only_threads: boolean };
export type ForumCategoryId = Pick<ForumCategory, "id">;
export type ForumCategoryData = Pick<ForumCategory, "group_id" | "name" | "description" | "position" | "admin_only_threads">;
export type UpdateForumCategoryData = Partial<ForumCategoryData>;
export type ForumCategoriesQuery = { group_id?: ForumGroup["id"] };
export type ForumCategoryTransaction<Transaction> = { clientTx: Transaction };
export type GetAllForumCategoriesParams<Transaction> = ForumCategoryTransaction<Transaction> & ForumCategoriesQuery & { lock?: boolean };
export type GetForumCategoryParams<Transaction> = ForumCategoryId & ForumCategoryTransaction<Transaction> & { lock?: boolean };
export type CreateForumCategoryParams<Transaction> = ForumCategoryTransaction<Transaction> & { category: ForumCategoryData };
export type UpdateForumCategoryParams<Transaction> = ForumCategoryId & ForumCategoryTransaction<Transaction> & { data: UpdateForumCategoryData };
export type DeleteForumCategoryParams<Transaction> = ForumCategoryId & ForumCategoryTransaction<Transaction>;
