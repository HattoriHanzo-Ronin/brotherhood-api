import type ForumPostsModel from "../../models/forum-posts-model.js";

export type ForumPostsServiceDependencies<Transaction> = { forumPostsModel: ForumPostsModel<Transaction>; entityError: (error: unknown) => void };
