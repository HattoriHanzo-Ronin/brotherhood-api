import { IMAGE_INPUT_TYPE } from "../config/image-conversion.js";
import { Router, json, raw } from "express";
import { CHARACTER_IMAGE_MAX_BYTES } from "../config/character-images.js";
import { USER_ROLE } from "../config/constants.js";
import Middlewares from "../middlewares/middlewares.js";
import type { TownCharactersRouterDependencies } from "../types/town-characters/town-characters-router.js";

export default function createTownCharactersRouter({
    townCharactersController,
    requireAuth,
    requireSameOrigin
}: TownCharactersRouterDependencies): Router {
    const router = Router();
    const parseJson = json({ limit: "16kb" });
    const parseImage = raw({ type: Object.values(IMAGE_INPUT_TYPE), limit: CHARACTER_IMAGE_MAX_BYTES });
    const { admin, cvz } = USER_ROLE;
    const { authorizedRoles, routeNotFound } = Middlewares;
    const requireCvz = authorizedRoles([cvz]);
    const requireCharacterManagement = [authorizedRoles([admin]), authorizedRoles([cvz])];

    router.get("/", requireAuth, requireCvz, townCharactersController.getAll);
    router.get("/:id/image", townCharactersController.getImage);

    router.post("/", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.create);
    router.post("/:id/gifts", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.addGift);

    router.patch("/:id", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.update);
    router.patch("/:id/gifts/:giftId", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.updateGiftPoints);
    router.patch("/:id/interactions", requireSameOrigin, requireAuth, requireCvz, parseJson, townCharactersController.updateInteraction);
    router.patch("/:id/image", requireSameOrigin, requireAuth, requireCharacterManagement, parseImage, townCharactersController.saveImage);

    router.put("/:id", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.update);
    router.put("/:id/gifts/:giftId", requireSameOrigin, requireAuth, requireCharacterManagement, parseJson, townCharactersController.updateGiftPoints);
    router.put("/:id/interactions", requireSameOrigin, requireAuth, requireCvz, parseJson, townCharactersController.updateInteraction);
    router.put("/:id/image", requireSameOrigin, requireAuth, requireCharacterManagement, parseImage, townCharactersController.saveImage);

    router.delete("/:id", requireSameOrigin, requireAuth, requireCharacterManagement, townCharactersController.delete);

    router.use(routeNotFound);

    return router;
}
