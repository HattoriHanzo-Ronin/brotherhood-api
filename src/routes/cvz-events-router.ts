import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { CvzEventsRouterDependencies } from "../types/cvz-events/cvz-events-router.js";

export default function createCvzEventsRouter({ cvzEventsController, requireAuth, requireSameOrigin }: CvzEventsRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const { admin, cvz } = USER_ROLE;
    const requireManagement = [requireAuth, authorizedRoles([admin]), authorizedRoles([cvz])];
    const parseJson = json({ limit: "16kb" });

    router.get("/", requireManagement, cvzEventsController.getAll);

    router.post("/", requireSameOrigin, requireManagement, parseJson, cvzEventsController.create);

    router.patch("/:id", requireSameOrigin, requireManagement, parseJson, cvzEventsController.update);

    router.put("/:id", requireSameOrigin, requireManagement, parseJson, cvzEventsController.update);

    router.use(routeNotFound);

    return router;
}
