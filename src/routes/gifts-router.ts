import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { GiftsRouterDependencies } from "../types/gifts/gifts-router.js";

export default function createGiftsRouter({ giftsController, requireAuth, requireSameOrigin }: GiftsRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const { admin, cvz } = USER_ROLE;
    const requireManagement = [requireAuth, authorizedRoles([admin]), authorizedRoles([cvz])];
    const parseJson = json({ limit: "16kb" });

    router.get("/", requireManagement, giftsController.getAll);

    router.post("/", requireSameOrigin, requireManagement, parseJson, giftsController.create);

    router.patch("/:id", requireSameOrigin, requireManagement, parseJson, giftsController.update);

    router.put("/:id", requireSameOrigin, requireManagement, parseJson, giftsController.update);

    router.delete("/:id", requireSameOrigin, requireManagement, giftsController.delete);

    router.use(routeNotFound);

    return router;
}
