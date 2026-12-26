import type { RequestHandler } from "express";
import type ForumGroupsController from "../../controllers/forum-groups-controller.js";

export type ForumGroupsRouterDependencies = { forumGroupsController: ForumGroupsController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
