import { createServer, type Server } from "node:http";
import { once } from "node:events";
import express from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import API_ERROR from "../../src/config/errors.js";
import Middlewares from "../../src/middlewares/middlewares.js";
import idSchema from "../../src/schemas/common/id-schema.js";
import ApiError from "../../src/utils/error/api-error.js";
import ZodUtils from "../../src/utils/zod-utils.js";

const { logError } = vi.hoisted(() => ({ logError: vi.fn() }));
vi.mock("../../src/utils/logger/logger.js", () => ({ default: { getLogger: () => ({ error: logError }) } }));
const ID = "3374f654-891e-4e8e-bbfb-e09cf75c3885";

describe("HTTP validation and error middleware", () => {
    let server: Server;
    let origin: string;

    beforeEach(async () => {
        vi.clearAllMocks();
        const app = express();
        app.post("/input", express.json({ limit: "128b" }), ({ body }, res) => {
            res.json(ZodUtils.validateData(body, idSchema));
        });
        app.get("/expected", () => {
            throw new ApiError({
                status: 400,
                apiError: API_ERROR.validationFailed,
                message: "Petición no válida",
                details: [{ field: "id", message: "Identificador no válido" }],
                cause: new Error("Private diagnostic")
            });
        });
        app.get("/unexpected", () => {
            throw new Error("Private diagnostic", { cause: new Error("Internal cause") });
        });
        app.get("/api-failure", () => {
            throw new ApiError({
                status: 500, apiError: API_ERROR.internalError, message: "Fallo controlado", cause: new Error("Private diagnostic")
            });
        });
        app.use(Middlewares.routeNotFound, Middlewares.errorHandler);
        server = createServer(app);
        server.listen(0, "127.0.0.1");
        await once(server, "listening");
        const address = server.address();
        if (!address || typeof address === "string") {
            throw new Error("Missing test server address");
        }

        origin = `http://127.0.0.1:${address.port}`;
    });

    afterEach(async () => {
        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });
    });

    it("accepts a UUID and returns field details for an invalid identifier", async () => {
        const valid = await fetch(`${origin}/input`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: ID })
        });
        expect(valid.status).toBe(200);
        expect(await valid.json()).toEqual({ id: ID });
        const invalid = await fetch(`${origin}/input`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "invalid" })
        });
        expect(invalid.status).toBe(400);
        expect(await invalid.json()).toEqual({
            code: "VALIDATION_FAILED", message: "Error al validar los datos", details: [{ field: "id", message: "UUID no válido" }]
        });
        expect(logError).not.toHaveBeenCalled();
    });

    it("preserves explicit API errors without exposing causes or logging client failures", async () => {
        const response = await fetch(`${origin}/expected`);
        expect(response.status).toBe(400);
        expect(await response.json()).toEqual({
            code: "VALIDATION_FAILED", message: "Petición no válida", details: [{ field: "id", message: "Identificador no válido" }]
        });
        expect(logError).not.toHaveBeenCalled();
    });

    it("returns safe errors for malformed JSON and oversized bodies", async () => {
        const malformed = await fetch(`${origin}/input`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: "{"
        });
        expect(malformed.status).toBe(400);
        expect(await malformed.json()).toEqual({ code: "VALIDATION_FAILED", message: "JSON no válido" });
        const oversized = await fetch(`${origin}/input`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "x".repeat(256) })
        });
        expect(oversized.status).toBe(413);
        expect(await oversized.json()).toEqual({ code: "PAYLOAD_TOO_LARGE", message: "Payload too large" });
        expect(logError).not.toHaveBeenCalled();
    });

    it.each([["/unexpected", "Error inesperado"], ["/api-failure", "Fallo controlado"]])(
        "logs server failure %s once and omits the query string from its path",
        async (path, message) => {
            const response = await fetch(`${origin}${path}?password=private-query`);
            expect(response.status).toBe(500);
            expect(await response.json()).toEqual({ code: "INTERNAL_ERROR", message });
            const missing = await fetch(`${origin}/missing`);
            expect(missing.status).toBe(404);
            expect(await missing.json()).toEqual({ code: "ROUTE_NOT_FOUND", message: "Page not found" });
            expect(logError).toHaveBeenCalledTimes(1);
            expect(logError).toHaveBeenCalledWith({
                event: "http.request.failed", message: "API request failed", context: "Method: GET", httpPath: path, error: expect.any(Error)
            });
        }
    );
});
