import type { RequestHandler } from "express";
import type ForumCategoriesController from "../../controllers/forum-categories-controller.js";

export type ForumCategoriesRouterDependencies = { forumCategoriesController: ForumCategoriesController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
