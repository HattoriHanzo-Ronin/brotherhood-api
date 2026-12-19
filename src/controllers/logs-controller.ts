import type { Response } from "express";
import API_ERROR from "../config/errors.js";
import logQuerySchema from "../schemas/logs-schema.js";
import ZodUtils from "../utils/zod-utils.js";
import type { LogsControllerDependencies, LogsHandler, LogsResponse } from "../types/log-records/logs-controller.js";

/**
 * Controller for listing log records
 *
 * @author HattoriHanzo-Ronin
 */
export default class LogsController {
    private readonly logsFacade: LogsControllerDependencies["logsFacade"];

    constructor({ logsFacade }: LogsControllerDependencies) {
        this.logsFacade = logsFacade;
    }

    getLogs: LogsHandler = async ({ query, headers, user: authUser }, res) => {
        res.set("Cross-Origin-Resource-Policy", "same-origin");
        const { date, page, level } = ZodUtils.validateData(query, logQuerySchema);
        const knownVersion = headers["if-none-match"]?.match(/^"([a-f0-9]{64})"$/)?.[1];
        const { version, data } = await this.logsFacade.getLogs(
            date === undefined ? { authUser } : { authUser, date, page, level, knownVersion }
        );
        res.set("Data-Version", version);
        if (data === null) {
            res.status(304).set("ETag", `"${knownVersion}"`).end();
            return;
        }

        if (Array.isArray(data)) {
            LogsController.sendResponse(res, data);
            return;
        }

        const { version: etag, ...pageData } = data;
        res.set("ETag", `"${etag}"`);
        LogsController.sendResponse(res, pageData);
    };

    methodNotAllowed: LogsHandler = ({ user: authUser }, res) => {
        this.logsFacade.authorizeRead({ authUser });
        res.status(405).set({ Allow: "GET", "Cross-Origin-Resource-Policy": "same-origin" });
        LogsController.sendResponse(res, { code: API_ERROR.methodNotAllowed, message: "Método no permitido" });
    };

    private static sendResponse(res: Response<LogsResponse>, data: LogsResponse): void {
        res.set("Content-Type", "application/json; charset=utf-8").end(JSON.stringify(data));
    }
}
