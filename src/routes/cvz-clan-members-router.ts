import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { CvzClanMembersRouterDependencies } from "../types/cvz-clan-members/cvz-clan-members-router.js";

export default function createCvzClanMembersRouter({ cvzClanMembersController, requireAuth, requireSameOrigin }: CvzClanMembersRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const { admin, cvz } = USER_ROLE;
    const requireManagement = [requireAuth, authorizedRoles([admin]), authorizedRoles([cvz])];
    const parseJson = json({ limit: "16kb" });

    router.post("/", requireSameOrigin, requireManagement, parseJson, cvzClanMembersController.create);

    router.patch("/:id", requireSameOrigin, requireManagement, parseJson, cvzClanMembersController.update);

    router.put("/:id", requireSameOrigin, requireManagement, parseJson, cvzClanMembersController.update);

    router.use(routeNotFound);

    return router;
}
