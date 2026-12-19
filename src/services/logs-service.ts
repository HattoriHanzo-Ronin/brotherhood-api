import type { LogDateListing, LogPageParams, VersionedLogPage } from "../types/log-records/logs-service.js";

export default interface LogsService {
    /**
     * Returns available log dates and their directory version
     *
     * @returns Log dates ordered from newest to oldest and their version
     */
    listLogDates(): Promise<LogDateListing>;

    /**
     * Returns the requested page of records for a UTC date
     *
     * @param params.date Log file date
     * @param [params.page] Page number starting at one
     * @param [params.level] Log level filter
     * @param [params.knownVersion] Page version already held by the client
     * @returns Log page or null when its version is unchanged
     */
    readLogPage(params: LogPageParams): Promise<VersionedLogPage | null>;
}
