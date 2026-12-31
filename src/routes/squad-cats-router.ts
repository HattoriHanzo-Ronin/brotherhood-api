import { IMAGE_INPUT_TYPE } from "../config/image-conversion.js";
import { Router, json, raw } from "express";
import { CHARACTER_IMAGE_MAX_BYTES } from "../config/character-images.js";
import { USER_ROLE } from "../config/constants.js";
import Middlewares from "../middlewares/middlewares.js";
import type { SquadCatsRouterDependencies } from "../types/squad-cats/squad-cats-router.js";

export default function createSquadCatsRouter({ squadCatsController, requireAuth, requireSameOrigin }: SquadCatsRouterDependencies): Router {
    const router = Router();
    const parseImage = raw({ type: Object.values(IMAGE_INPUT_TYPE), limit: CHARACTER_IMAGE_MAX_BYTES });
    const parseJson = json({ limit: "16kb" });
    const { admin, cvz } = USER_ROLE;
    const { authorizedRoles, routeNotFound } = Middlewares;
    const requireCvz = authorizedRoles([cvz]);
    const requireManagement = [authorizedRoles([admin]), authorizedRoles([cvz])];

    router.get("/:id/image", squadCatsController.getImage);
    router.get("/", requireAuth, requireCvz, squadCatsController.getAll);

    router.post("/", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatsController.create);

    router.patch("/:id/image", requireSameOrigin, requireAuth, requireManagement, parseImage, squadCatsController.saveImage);
    router.patch("/:id", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatsController.update);

    router.put("/:id/image", requireSameOrigin, requireAuth, requireManagement, parseImage, squadCatsController.saveImage);
    router.put("/:id", requireSameOrigin, requireAuth, requireManagement, parseJson, squadCatsController.update);

    router.delete("/:id", requireSameOrigin, requireAuth, requireManagement, squadCatsController.delete);

    router.use(routeNotFound);

    return router;
}
