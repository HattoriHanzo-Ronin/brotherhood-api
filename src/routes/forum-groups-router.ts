import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { ForumGroupsRouterDependencies } from "../types/forum-groups/forum-groups-router.js";

export default function createForumGroupsRouter({ forumGroupsController, requireAuth, requireSameOrigin }: ForumGroupsRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const { admin, forum } = USER_ROLE;
    const requireForum = [requireAuth, authorizedRoles([forum])];
    const requireManagement = [...requireForum, authorizedRoles([admin])];
    const parseJson = json({ limit: "16kb" });

    router.get("/", requireForum, forumGroupsController.getAll);
    router.get("/:id", requireForum, forumGroupsController.getById);

    router.post("/", requireSameOrigin, requireManagement, parseJson, forumGroupsController.create);

    router.patch("/:id", requireSameOrigin, requireManagement, parseJson, forumGroupsController.update);

    router.put("/:id", requireSameOrigin, requireManagement, parseJson, forumGroupsController.update);

    router.delete("/:id", requireSameOrigin, requireManagement, forumGroupsController.delete);

    router.use(routeNotFound);

    return router;
}
