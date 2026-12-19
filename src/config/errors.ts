const API_ERROR = Object.freeze({
    routeNotFound: "ROUTE_NOT_FOUND",
    originNotAllowed: "ORIGIN_NOT_ALLOWED",
    payloadTooLarge: "PAYLOAD_TOO_LARGE",
    internalError: "INTERNAL_ERROR",
    validationFailed: "VALIDATION_FAILED",
    aclPermissionDenied: "ACL_PERMISSION_DENIED",
    userAccountLinkConflict: "USER_ACCOUNT_LINK_CONFLICT",
    userMainAccountNotFound: "USER_MAIN_ACCOUNT_NOT_FOUND",
    userUsernameAlreadyExists: "USER_USERNAME_ALREADY_EXISTS",
    userNotFound: "USER_NOT_FOUND",
    userInvalidCredentials: "USER_INVALID_CREDENTIALS",
    userIncorrectPassword: "USER_INCORRECT_PASSWORD",
    userEmptyUpdate: "USER_EMPTY_UPDATE",
    aclRoleRequired: "ACL_ROLE_REQUIRED",
    aclRoleCreateFailed: "ACL_ROLE_CREATE_FAILED",
    aclRoleUpdateFailed: "ACL_ROLE_UPDATE_FAILED",
    authenticationRequired: "AUTHENTICATION_REQUIRED",
    refreshTokenUserNotFound: "REFRESH_TOKEN_USER_NOT_FOUND",
    invalidToken: "INVALID_TOKEN",
} as const);

export default API_ERROR;
