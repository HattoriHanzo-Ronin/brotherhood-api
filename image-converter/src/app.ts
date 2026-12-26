import express, { type Express } from "express";
import Middlewares from "./middlewares/middlewares.js";
import createImagesRouter from "./routes/images-router.js";
import type { ImageRouterDependencies } from "./types/images.js";

export default function createApp(dependencies: ImageRouterDependencies): Express {
    const app = express();
    const { ROUTE_NOT_FOUND, ERROR_HANDLER } = Middlewares;

    app.disable("x-powered-by");
    app.use("/images", createImagesRouter(dependencies));

    app.use(ROUTE_NOT_FOUND, ERROR_HANDLER);
    return app;
}
