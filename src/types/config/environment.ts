import type { LogLevel } from "../logger/logger.js";

export type Environment = Readonly<{
    port: number;
    logLevel: LogLevel;
    logDirectory: string;
    logRetentionWeeks: number;
    logCleanupWeekday: number;
    logCleanupHour: number;
}>;
