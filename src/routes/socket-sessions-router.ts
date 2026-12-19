import { Router } from "express";
import Middlewares from "../middlewares/middlewares.js";
import type { SocketSessionsRouterDependencies } from "../types/socket-sessions/socket-sessions-router.js";

export default function createSocketSessionsRouter({
    socketSessionsController, requireAuth, requireSameOrigin
}: SocketSessionsRouterDependencies): Router {
    const router = Router();

    router.post("/", requireSameOrigin, requireAuth, socketSessionsController.create);
    router.post("/:id/refresh", requireSameOrigin, requireAuth, socketSessionsController.refresh);

    router.delete("/:id", requireSameOrigin, requireAuth, socketSessionsController.close);

    router.use(Middlewares.routeNotFound);

    return router;
}
