import { Router, json } from "express";
import type { UsersRouterDependencies } from "../types/users/users-router.js";
import { USER_ROLE } from "../config/constants.js";
import Middlewares from "../middlewares/middlewares.js";

export default function createUsersRouter({ usersController, requireAuth, requireSameOrigin }: UsersRouterDependencies): Router {
    const router = Router();
    const parseJson = json({ limit: "16kb" });
    const { admin } = USER_ROLE;
    const { authorizedRoles, routeNotFound } = Middlewares;

    router.get("/", requireAuth, authorizedRoles([admin]), usersController.getAll);
    router.get("/:id", requireAuth, authorizedRoles([admin]), usersController.getById);

    router.post("/", requireSameOrigin, requireAuth, authorizedRoles([admin]), parseJson, usersController.create);

    router.patch("/", requireSameOrigin, requireAuth, parseJson, usersController.update);
    router.patch("/password", requireSameOrigin, requireAuth, parseJson, usersController.changePassword);

    router.put("/", requireSameOrigin, requireAuth, parseJson, usersController.update);
    router.put("/password", requireSameOrigin, requireAuth, parseJson, usersController.changePassword);

    router.delete("/:id", requireSameOrigin, requireAuth, authorizedRoles([admin]), usersController.delete);

    router.use(routeNotFound);

    return router;
}
