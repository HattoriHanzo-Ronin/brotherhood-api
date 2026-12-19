import { Router } from "express";
import { USER_ROLE } from "../config/constants.js";
import Middlewares from "../middlewares/middlewares.js";
import type { LogsRouterDependencies } from "../types/log-records/logs-router.js";

export default function createLogsRouter({ logsController, requireAuth }: LogsRouterDependencies): Router {
    const router = Router();
    const requireAdmin = Middlewares.authorizedRoles([USER_ROLE.admin]);

    router.head("/", requireAuth, requireAdmin, logsController.methodNotAllowed);

    router.get("/", requireAuth, requireAdmin, logsController.getLogs);

    router.all("/", requireAuth, requireAdmin, logsController.methodNotAllowed);

    router.use(Middlewares.routeNotFound);

    return router;
}
