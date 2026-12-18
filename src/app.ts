import express from "express";
import type { Express } from "express";
import { errorHandler, routeNotFound } from "./middlewares/middlewares.js";

/**
 * Creates the Express application
 *
 * @returns Configured Express application
 */
export default function createApp(): Express {
    const app = express();

    app.disable("x-powered-by");

    app.use(routeNotFound, errorHandler);

    return app;
}
