import type { RequestHandler } from "express";
import type TownCharactersController from "../../controllers/town-characters-controller.js";

export type TownCharactersRouterDependencies = {
    townCharactersController: TownCharactersController;
    requireAuth: RequestHandler;
    requireSameOrigin: RequestHandler;
};
