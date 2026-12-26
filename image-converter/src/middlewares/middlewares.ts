import type { ErrorRequestHandler, RequestHandler } from "express";
import ImageConversionError from "../utils/error/image-conversion-error.js";

/**
 * HTTP middlewares for the image converter
 *
 * @author HattoriHanzo-Ronin
 */
export default class Middlewares {
    static readonly ROUTE_NOT_FOUND: RequestHandler = (_req, res) => {
        res.status(404).json({ message: "Page not found" });
    };

    static readonly ERROR_HANDLER: ErrorRequestHandler = (error: unknown, _req, res, next) => {
        if (res.headersSent) {
            next(error);
            return;
        }

        if (error instanceof ImageConversionError) {
            res.status(error.status).json({ message: error.message });
            return;
        }

        if (error instanceof Error && "type" in error && error.type === "entity.too.large") {
            res.status(413).json({ message: "Image exceeds the size limit" });
            return;
        }

        console.error("Image converter request failed", error);
        res.status(500).json({ message: "Image conversion failed" });
    };
}
