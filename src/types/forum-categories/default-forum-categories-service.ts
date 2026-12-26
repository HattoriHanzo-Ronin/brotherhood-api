import type ForumCategoriesModel from "../../models/forum-categories-model.js";

export type ForumCategoriesServiceDependencies<Transaction> = { forumCategoriesModel: ForumCategoriesModel<Transaction>; entityError: (error: unknown) => void };
