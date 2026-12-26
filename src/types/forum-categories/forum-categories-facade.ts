import type { ForumCategoryData, UpdateForumCategoryData, ForumCategoryId } from "./forum-categories-model.js";

export type CreateForumCategoryFacadeParams = { category: ForumCategoryData };
export type UpdateForumCategoryFacadeParams = ForumCategoryId & { data: UpdateForumCategoryData };
