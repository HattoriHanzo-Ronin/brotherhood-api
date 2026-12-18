const LOG_EVENT = Object.freeze({
    serviceStartFailed: "service.start.failed",
    httpRequestFailed: "http.request.failed",
} as const);

export default LOG_EVENT;
