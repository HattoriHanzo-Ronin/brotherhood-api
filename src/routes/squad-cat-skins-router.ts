import { IMAGE_INPUT_TYPE } from "../config/image-conversion.js";
import { Router, json, raw } from "express";
import { CHARACTER_IMAGE_MAX_BYTES } from "../config/character-images.js";
import { USER_ROLE } from "../config/constants.js";
import Middlewares from "../middlewares/middlewares.js";
import type { SquadCatSkinsRouterDependencies } from "../types/squad-cat-skins/squad-cat-skins-router.js";

export default function createSquadCatSkinsRouter({ squadCatSkinsController, requireAuth, requireSameOrigin }: SquadCatSkinsRouterDependencies): Router {
    const router = Router();
    const parseImage = raw({ type: Object.values(IMAGE_INPUT_TYPE), limit: CHARACTER_IMAGE_MAX_BYTES });
    const parseJson = json({ limit: "16kb" });
    const { admin, cvz } = USER_ROLE;
    const { authorizedRoles, routeNotFound } = Middlewares;
    const requireManagement = [authorizedRoles([admin]), authorizedRoles([cvz])];

    router.get("/:id/image", squadCatSkinsController.getImage);
    router.get("/", requireAuth, requireManagement, squadCatSkinsController.getAll);

    router.post("/", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatSkinsController.create);

    router.patch("/:id/image", requireSameOrigin, requireAuth, requireManagement, parseImage, squadCatSkinsController.saveImage);
    router.patch("/:id", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatSkinsController.update);

    router.put("/:id/image", requireSameOrigin, requireAuth, requireManagement, parseImage, squadCatSkinsController.saveImage);
    router.put("/:id", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatSkinsController.update);

    router.delete("/:id", requireSameOrigin, requireAuth, requireManagement, squadCatSkinsController.delete);

    router.use(routeNotFound);

    return router;
}
