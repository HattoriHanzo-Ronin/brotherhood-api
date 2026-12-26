import { Router, json } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { ForumCategoriesRouterDependencies } from "../types/forum-categories/forum-categories-router.js";

export default function createForumCategoriesRouter({ forumCategoriesController, requireAuth, requireSameOrigin }: ForumCategoriesRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const { admin, forum } = USER_ROLE;
    const requireForum = [requireAuth, authorizedRoles([forum])];
    const requireManagement = [...requireForum, authorizedRoles([admin])];
    const parseJson = json({ limit: "16kb" });

    router.get("/", requireForum, forumCategoriesController.getAll);
    router.get("/:id", requireForum, forumCategoriesController.getById);

    router.post("/", requireSameOrigin, requireManagement, parseJson, forumCategoriesController.create);

    router.patch("/:id", requireSameOrigin, requireManagement, parseJson, forumCategoriesController.update);

    router.put("/:id", requireSameOrigin, requireManagement, parseJson, forumCategoriesController.update);

    router.delete("/:id", requireSameOrigin, requireManagement, forumCategoriesController.delete);

    router.use(routeNotFound);

    return router;
}
