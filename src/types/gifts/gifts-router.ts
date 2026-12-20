import type { RequestHandler } from "express";
import type GiftsController from "../../controllers/gifts-controller.js";

export type GiftsRouterDependencies = { giftsController: GiftsController; requireAuth: RequestHandler; requireSameOrigin: RequestHandler };
