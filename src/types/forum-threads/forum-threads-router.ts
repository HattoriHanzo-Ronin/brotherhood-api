import type { RequestHandler } from "express";
import type ForumThreadsController from "../../controllers/forum-threads-controller.js";

export type ForumThreadsRouterDependencies = { forumThreadsController: ForumThreadsController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
