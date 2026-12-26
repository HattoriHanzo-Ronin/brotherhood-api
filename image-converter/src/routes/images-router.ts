import Middlewares from "../middlewares/middlewares.js";
import { raw, Router } from "express";
import { IMAGE_TYPE, MAX_IMAGE_BYTES } from "../config/images.js";
import type { ImageRouterDependencies } from "../types/images.js";

export default function createImagesRouter({ imageController }: ImageRouterDependencies): Router {
    const router = Router();
    const parseImage = raw({ type: Object.values(IMAGE_TYPE), limit: MAX_IMAGE_BYTES });

    router.post("/webp", parseImage, imageController.convert);

    router.use(Middlewares.ROUTE_NOT_FOUND);

    return router;
}
