import type { LOG_SERVICE } from "../../config/log-services.js";
import type { LogLevel } from "../logger/logger.js";

export type LogValue = string | number | boolean | null | LogValue[] | { [key: string]: LogValue };

export type LogRecord = {
    readonly timestamp: string;
    readonly level: LogLevel;
    readonly service: typeof LOG_SERVICE;
    readonly source: string;
    readonly event: string;
    readonly message: string;
    readonly context?: string;
    readonly httpPath?: string;
    readonly error?: LogValue;
};

export type LogDateListing = { readonly dates: string[]; readonly version: string };
export type LogFileParams = { date: string };
export type LogPageParams = LogFileParams & { page?: number; level?: LogLevel; knownVersion?: string };

export type LogPage = {
    readonly records: readonly LogRecord[];
    readonly nextPage: number | null;
    readonly totalPages: number;
};

export type VersionedLogPage = LogPage & { readonly version: string };
