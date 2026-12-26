import type { RequestHandler } from "express";
import type ForumGroupsFacade from "../../facades/forum-groups-facade.js";
import type { ForumGroup, ForumGroupId, UpdateForumGroupData } from "./forum-groups-model.js";
import type { ForumGroupData } from "./forum-groups-model.js";

export type ForumGroupsControllerDependencies = { forumGroupsFacade: ForumGroupsFacade };
export type GetAllForumGroupsHandler = RequestHandler<Record<string, never>, ForumGroup[]>;
export type GetForumGroupHandler = RequestHandler<ForumGroupId, ForumGroup>;
export type CreateForumGroupHandler = RequestHandler<Record<string, never>, ForumGroup, ForumGroupData>;
export type UpdateForumGroupHandler = RequestHandler<ForumGroupId, ForumGroup, UpdateForumGroupData>;
export type DeleteForumGroupHandler = RequestHandler<ForumGroupId, ForumGroupId>;
