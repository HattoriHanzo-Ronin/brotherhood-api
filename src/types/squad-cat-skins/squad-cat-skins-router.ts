import type { RequestHandler } from "express";
import type SquadCatSkinsController from "../../controllers/squad-cat-skins-controller.js";

export type SquadCatSkinsRouterDependencies = {
    squadCatSkinsController: SquadCatSkinsController;
    requireAuth: RequestHandler;
    requireSameOrigin: RequestHandler;
};
