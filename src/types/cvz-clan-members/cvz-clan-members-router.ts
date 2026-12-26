import type { RequestHandler } from "express";
import type CvzClanMembersController from "../../controllers/cvz-clan-members-controller.js";

export type CvzClanMembersRouterDependencies = { cvzClanMembersController: CvzClanMembersController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
