import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import type { AuthRouterDependencies } from "../types/auth/auth-router.js";

export default function createAuthRouter({ authController, requireAuth, requireSameOrigin }: AuthRouterDependencies): Router {
    const router = Router();
    const { routeNotFound } = Middlewares;

    router.post("/", requireSameOrigin, json({ limit: "16kb" }), authController.login);
    router.post("/refresh", requireSameOrigin, authController.refresh);

    router.delete("/", requireSameOrigin, requireAuth, authController.logout);

    router.use(routeNotFound);

    return router;
}
