import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { ForumThreadsRouterDependencies } from "../types/forum-threads/forum-threads-router.js";

export default function createForumThreadsRouter({ forumThreadsController, requireAuth, requireSameOrigin }: ForumThreadsRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const requireForum = [requireAuth, authorizedRoles([USER_ROLE.forum])];
    const parseJson = json({ limit: "16kb" });

    router.get("/", requireForum, forumThreadsController.getAll);
    router.get("/:id", requireForum, forumThreadsController.getById);

    router.post("/", requireSameOrigin, requireForum, parseJson, forumThreadsController.create);

    router.patch("/:id", requireSameOrigin, requireForum, parseJson, forumThreadsController.update);

    router.put("/:id", requireSameOrigin, requireForum, parseJson, forumThreadsController.update);

    router.delete("/:id", requireSameOrigin, requireForum, forumThreadsController.delete);

    router.use(routeNotFound);

    return router;
}
