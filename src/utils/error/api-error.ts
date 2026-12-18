import API_ERROR from "../../config/errors.js";
import type { ApiErrorCode, ApiErrorDetails, ApiErrorOptions, ErrorCondition } from "../../types/utils/api-error.js";

/**
 * Error response safe to return to API clients
 *
 * @author HattoriHanzo-Ronin
 */
export default class ApiError extends Error {
    readonly status: number;
    readonly code: ApiErrorCode;
    readonly details?: ApiErrorDetails;

    constructor(options: ApiErrorOptions);
    constructor(status: number, code: ApiErrorCode, message: string, details?: ApiErrorDetails, options?: ErrorOptions);
    constructor(input: ApiErrorOptions | number, code?: ApiErrorCode, message?: string, details?: ApiErrorDetails, options?: ErrorOptions) {
        const error = typeof input === "number"
            ? { status: input, apiError: code, message, details, cause: options?.cause }
            : input;
        super(error.message, { cause: error.cause });
        this.name = "ApiError";
        this.status = error.status ?? 500;
        this.code = error.apiError ?? API_ERROR.internalError;
        this.details = error.details;
    }

    /**
     * Evaluates conditional API error actions
     *
     * @param errors Error conditions to evaluate
     */
    static handle(errors: ErrorCondition[]): void {
        for (const { condition, execute, message, status, apiError, cause } of errors) {
            if (condition) {
                if (execute) {
                    execute();
                }

                if (message) {
                    throw new ApiError({ message, status, apiError, cause });
                }
            }
        }
    }
}
