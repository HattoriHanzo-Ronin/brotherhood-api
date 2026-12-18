const API_ERROR = Object.freeze({
    routeNotFound: "ROUTE_NOT_FOUND",
    payloadTooLarge: "PAYLOAD_TOO_LARGE",
    internalError: "INTERNAL_ERROR",
    validationFailed: "VALIDATION_FAILED",
} as const);

export default API_ERROR;
