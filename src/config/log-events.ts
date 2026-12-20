const LOG_EVENT = Object.freeze({
    serviceStartFailed: "service.start.failed",
    httpRequestFailed: "http.request.failed",
    characterImageCleanupFailed: "character.image.cleanup.failed",
    logsWatchFailed: "logs.watch.failed",
    socketFailure: "socket.failure"
} as const);

export default LOG_EVENT;
