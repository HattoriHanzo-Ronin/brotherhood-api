import type { AuthUserParams } from "../types/auth/auth-facade.js";
import type { GetLogsParams, LogsResult } from "../types/log-records/logs-facade.js";

export default interface LogsFacade {
    /**
     * Returns available dates or a page of logs
     *
     * @param params.authUser Authenticated user
     * @param [params.date] Date to read
     * @param [params.page] Page number when reading a date
     * @param [params.level] Log level filter when reading a date
     * @param [params.knownVersion] Page version already held by the client
     * @returns Log dates or page with file collection version
     */
    getLogs(params: GetLogsParams): Promise<LogsResult>;

    /**
     * Checks whether the user may read the logs
     *
     * @param params.authUser Authenticated user
     */
    authorizeRead(params: AuthUserParams): void;

    /**
     * Stops checking the log files for changes
     */
    stopWatching(): void;
}
