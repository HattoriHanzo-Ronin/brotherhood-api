const LOG_EVENT = Object.freeze({
    serviceStartFailed: "service.start.failed",
    httpRequestFailed: "http.request.failed",
    socketFailure: "socket.failure"
} as const);

export default LOG_EVENT;
