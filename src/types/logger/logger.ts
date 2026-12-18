export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogEvent = {
    event: string;
    message: string;
    context?: string;
    httpPath?: string;
    error?: unknown;
    redact?: string[];
    completeResult?: boolean;
};

export type LoggerOptions = { level: LogLevel; directory: string; retentionWeeks: number };
