export type ApiErrorCode = string;
export type ApiErrorDetails = { field?: string; message: string }[];
export type ApiErrorOptions = {
    message: string;
    status?: number;
    apiError?: ApiErrorCode;
    details?: ApiErrorDetails;
    cause?: unknown;
};
export type ErrorCondition = Omit<Partial<ApiErrorOptions>, "details"> & { condition: boolean; execute?: () => void };
