import type { RequestHandler } from "express";
import type ForumPostsController from "../../controllers/forum-posts-controller.js";

export type ForumPostsRouterDependencies = { forumPostsController: ForumPostsController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
