import type SocketSessionsFacade from "../../facades/socket-sessions-facade.js";
import type LogsService from "../../services/logs-service.js";
import type { AuthUserParams } from "../auth/auth-facade.js";
import type { LogPageParams, VersionedLogPage } from "./logs-service.js";

export type LogsFacadeDependencies = {
    logsService: LogsService;
    socketSessionsFacade: Pick<SocketSessionsFacade<unknown>, "notify">;
};
export type GetLogsParams = AuthUserParams & (LogPageParams | { date?: never; page?: never; level?: never });
export type LogsResult = { version: string; data: string[] | VersionedLogPage | null };
export type LogWatcher = { version: string; checkFailed: boolean; timer?: NodeJS.Timeout };

export type LogWatcherParams = { watcher: LogWatcher };
