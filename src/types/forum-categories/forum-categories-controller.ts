import type { RequestHandler } from "express";
import type ForumCategoriesFacade from "../../facades/forum-categories-facade.js";
import type { ForumCategory, ForumCategoryId, UpdateForumCategoryData } from "./forum-categories-model.js";
import type { ForumCategoryData } from "./forum-categories-model.js";

export type ForumCategoriesControllerDependencies = { forumCategoriesFacade: ForumCategoriesFacade };
export type GetAllForumCategoriesHandler = RequestHandler<Record<string, never>, ForumCategory[]>;
export type GetForumCategoryHandler = RequestHandler<ForumCategoryId, ForumCategory>;
export type CreateForumCategoryHandler = RequestHandler<Record<string, never>, ForumCategory, ForumCategoryData>;
export type UpdateForumCategoryHandler = RequestHandler<ForumCategoryId, ForumCategory, UpdateForumCategoryData>;
export type DeleteForumCategoryHandler = RequestHandler<ForumCategoryId, ForumCategoryId>;
