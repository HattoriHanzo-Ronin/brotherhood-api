import API_ERROR from "../../config/errors.js";
import { LOG_SERVICE } from "../../config/log-services.js";
import LOG_EVENT from "../../config/log-events.js";
import Logger from "../../utils/logger/logger.js";
import { SOCKET_ENTITY, USER_ROLE } from "../../config/constants.js";
import ApiError from "../../utils/error/api-error.js";
import type { AuthUserParams } from "../../types/auth/auth-facade.js";
import type { GetLogsParams, LogsFacadeDependencies, LogWatcher, LogWatcherParams } from "../../types/log-records/logs-facade.js";
import type LogsFacade from "../logs-facade.js";

const { aclPermissionDenied, logsNotFound, logsReadFailed } = API_ERROR;

/**
 * Coordinates authorized access to local logs
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultLogsFacade implements LogsFacade {
    private static readonly LOGGER = Logger.getLogger(DefaultLogsFacade);
    private static readonly CHECK_INTERVAL = 5_000;
    private watcher?: LogWatcher;

    constructor(private readonly dependencies: LogsFacadeDependencies) {}

    async getLogs({ authUser, ...params }: GetLogsParams) {
        this.authorizeRead({ authUser });
        try {
            const { logsService } = this.dependencies;
            const { dates, version } = await logsService.listLogDates();
            this.watch({ version });
            const data = params.date === undefined ? dates : await logsService.readLogPage(params);
            return { version, data };
        } catch (error) {
            if (error instanceof ApiError) {
                throw error;
            }

            const { date, page, level } = params;
            if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ELOOP")) {
                throw new ApiError(404, logsNotFound, "No se encontraron registros");
            }

            throw new ApiError({
                message: "No se pudieron leer los registros",
                apiError: logsReadFailed,
                cause: new Error(`Failed to read local logs for ${date ?? "all dates"} (page ${page ?? 1}, level ${level ?? "all"})`, { cause: error })
            });
        }
    }

    authorizeRead({ authUser: { roles, scope } }: AuthUserParams) {
        const { admin } = USER_ROLE;
        if (!roles.includes(admin) || !scope?.includes(admin)) {
            throw new ApiError(403, aclPermissionDenied, "No tiene permisos para realizar esa acción");
        }
    }

    stopWatching() {
        clearTimeout(this.watcher?.timer);
        this.watcher = undefined;
    }

    private watch({ version }: Pick<LogWatcher, "version">): void {
        if (this.watcher) {
            return;
        }

        const watcher = { version, checkFailed: false };
        this.watcher = watcher;
        this.scheduleCheck({ watcher });
    }

    private scheduleCheck({ watcher }: LogWatcherParams): void {
        if (this.watcher !== watcher) {
            return;
        }

        watcher.timer = setTimeout(() => this.checkVersion({ watcher }), DefaultLogsFacade.CHECK_INTERVAL).unref();
    }

    private async checkVersion({ watcher }: LogWatcherParams): Promise<void> {
        try {
            const { version } = await this.dependencies.logsService.listLogDates();
            if (this.watcher !== watcher) {
                return;
            }

            watcher.checkFailed = false;
            if (version !== watcher.version) {
                watcher.version = version;
                this.dependencies.socketSessionsFacade.notify({ entity: SOCKET_ENTITY.logs, service: LOG_SERVICE, version });
            }
        } catch (error) {
            if (this.watcher === watcher && !watcher.checkFailed) {
                watcher.checkFailed = true;
                DefaultLogsFacade.LOGGER.warn({
                    event: LOG_EVENT.logsWatchFailed,
                    message: "Failed to check local log versions",
                    context: `Service: ${LOG_SERVICE}`,
                    error
                });
            }
        } finally {
            this.scheduleCheck({ watcher });
        }
    }
}
