import type { NextFunction, Request, Response } from "express";
import API_ERROR from "../config/errors.js";
import LOG_EVENT from "../config/log-events.js";
import Logger from "../utils/logger/logger.js";
import ApiError from "../utils/error/api-error.js";

const { routeNotFound: routeNotFoundCode, payloadTooLarge, internalError, validationFailed } = API_ERROR;
const { httpRequestFailed } = LOG_EVENT;

/**
 * Shared HTTP middlewares
 *
 * @author HattoriHanzo-Ronin
 */
export default class Middlewares {
    private static readonly LOGGER = Logger.getLogger(Middlewares);

    /**
     * Responds to an unknown route
     *
     * @param _req Request
     * @param res Response
     */
    static routeNotFound(_req: Request, res: Response): void {
        res.status(404).json({ code: routeNotFoundCode, message: "Page not found" });
    }

    /**
     * Handles HTTP errors and records unexpected failures
     *
     * @param error Error reported by the request
     * @param req HTTP request
     * @param res Response
     * @param next Next error middleware
     */
    static errorHandler(error: unknown, { method, path }: Request, res: Response, next: NextFunction): void {
        if (res.headersSent) {
            next(error);
            return;
        }

        if (error instanceof ApiError) {
            const { status, code, message, details } = error;
            if (status >= 500) {
                Middlewares.logRequestFailure({ method, path }, error);
            }

            res.status(status).json({ code, message, details });
            return;
        }

        if (typeof error === "object" && error !== null && "type" in error) {
            if (error.type === "entity.parse.failed") {
                res.status(400).json({ code: validationFailed, message: "JSON no válido" });
                return;
            }

            if (error.type === "entity.too.large") {
                res.status(413).json({ code: payloadTooLarge, message: "Payload too large" });
                return;
            }
        }

        Middlewares.logRequestFailure({ method, path }, error);
        res.status(500).json({ code: internalError, message: "Error inesperado" });
    }

    private static logRequestFailure({ method, path }: Pick<Request, "method" | "path">, error: unknown): void {
        Middlewares.LOGGER.error({
            event: httpRequestFailed,
            message: "API request failed",
            context: `Method: ${method}`,
            httpPath: path,
            error
        });
    }
}
