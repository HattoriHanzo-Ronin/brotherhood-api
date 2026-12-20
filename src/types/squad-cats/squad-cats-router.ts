import type { RequestHandler } from "express";
import type SquadCatsController from "../../controllers/squad-cats-controller.js";

export type SquadCatsRouterDependencies = {
    squadCatsController: SquadCatsController;
    requireAuth: RequestHandler;
    requireSameOrigin: RequestHandler;
};
