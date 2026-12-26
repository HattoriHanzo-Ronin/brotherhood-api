import type ForumGroupsModel from "../../models/forum-groups-model.js";

export type ForumGroupsServiceDependencies<Transaction> = { forumGroupsModel: ForumGroupsModel<Transaction>; entityError: (error: unknown) => void };
