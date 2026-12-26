import type { RequestHandler } from "express";
import type ForumThreadsFacade from "../../facades/forum-threads-facade.js";
import type { ForumThreadDetails, ForumThreadId, ForumThreadsPage, UpdateForumThreadData } from "./forum-threads-model.js";
import type { CreateForumThread } from "./forum-threads-facade.js";

export type ForumThreadsControllerDependencies = { forumThreadsFacade: ForumThreadsFacade };
export type GetAllForumThreadsHandler = RequestHandler<Record<string, never>, ForumThreadsPage>;
export type GetForumThreadHandler = RequestHandler<ForumThreadId, ForumThreadDetails>;
export type CreateForumThreadHandler = RequestHandler<Record<string, never>, ForumThreadDetails, CreateForumThread>;
export type UpdateForumThreadHandler = RequestHandler<ForumThreadId, ForumThreadDetails, UpdateForumThreadData>;
export type DeleteForumThreadHandler = RequestHandler<ForumThreadId, ForumThreadId>;
