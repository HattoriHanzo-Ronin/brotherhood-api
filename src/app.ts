import express from "express";
import type { Express } from "express";
import Middlewares from "./middlewares/middlewares.js";

export default function createApp(): Express {
    const app = express();
    const { errorHandler, routeNotFound } = Middlewares;

    app.disable("x-powered-by");

    app.use(routeNotFound, errorHandler);

    return app;
}
