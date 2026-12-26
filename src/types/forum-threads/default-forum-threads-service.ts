import type ForumThreadsModel from "../../models/forum-threads-model.js";

export type ForumThreadsServiceDependencies<Transaction> = { forumThreadsModel: ForumThreadsModel<Transaction>; entityError: (error: unknown) => void };
