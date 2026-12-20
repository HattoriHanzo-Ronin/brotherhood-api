import type { RequestHandler } from "express";
import type CvzEventsController from "../../controllers/cvz-events-controller.js";

export type CvzEventsRouterDependencies = { cvzEventsController: CvzEventsController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
