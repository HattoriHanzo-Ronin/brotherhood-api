const LOG_SERVICE = "main-api";
const LOG_LEVELS = Object.freeze({ debug: "debug", info: "info", warn: "warn", error: "error" } as const);
const LOG_PAGE_SIZE = 10;

export { LOG_SERVICE, LOG_LEVELS, LOG_PAGE_SIZE };
