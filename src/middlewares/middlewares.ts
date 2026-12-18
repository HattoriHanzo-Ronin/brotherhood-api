import type { RequestHandler, ErrorRequestHandler } from "express";

const routeNotFound: RequestHandler = (_req, res) => {
    res.status(404).json({ code: "ROUTE_NOT_FOUND", message: "Page not found" });
};

const errorHandler: ErrorRequestHandler = (error: unknown, { method, path }, res, next) => {
    console.error(`API request failed\nMethod: ${method}\nPath: ${path}`, error);

    if (res.headersSent) {
        next(error);
        return;
    }

    res.status(500).json({ code: "INTERNAL_ERROR", message: "Unexpected error" });
};

export { routeNotFound, errorHandler };
