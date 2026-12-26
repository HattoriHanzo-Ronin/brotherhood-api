import { FORUM_IMAGE_MAX_BYTES, FORUM_IMAGE_INPUT_TYPE } from "../config/forum-images.js";
import { Router, json, raw } from "express";
import Middlewares from "../middlewares/middlewares.js";
import { USER_ROLE } from "../config/constants.js";
import type { ForumPostsRouterDependencies } from "../types/forum-posts/forum-posts-router.js";

export default function createForumPostsRouter({ forumPostsController, requireAuth, requireSameOrigin }: ForumPostsRouterDependencies): Router {
    const router = Router();
    const { authorizedRoles, routeNotFound } = Middlewares;
    const requireForum = [requireAuth, authorizedRoles([USER_ROLE.forum])];
    const parseJson = json({ limit: "16kb" });

    const parseImage = raw({ type: Object.values(FORUM_IMAGE_INPUT_TYPE), limit: FORUM_IMAGE_MAX_BYTES });

    router.get("/", requireForum, forumPostsController.getAll);
    router.get("/:id", requireForum, forumPostsController.getById);
    router.get("/:id/images", requireForum, forumPostsController.listImages);
    router.get("/:id/images/:userId/:imageId", requireForum, forumPostsController.getImage);

    router.post("/", requireSameOrigin, requireForum, parseJson, forumPostsController.create);
    router.post("/:id/images", requireSameOrigin, requireForum, parseImage, forumPostsController.uploadImage);

    router.patch("/:id", requireSameOrigin, requireForum, parseJson, forumPostsController.update);

    router.put("/:id", requireSameOrigin, requireForum, parseJson, forumPostsController.update);

    router.delete("/:id", requireSameOrigin, requireForum, forumPostsController.delete);
    router.delete("/:id/images/:userId/:imageId", requireSameOrigin, requireForum, forumPostsController.deleteImage);

    router.use(routeNotFound);

    return router;
}
