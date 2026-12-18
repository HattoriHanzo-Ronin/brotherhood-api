import { DatabaseError } from "pg-protocol";
import API_ERROR from "../../../config/errors.js";
import ApiError from "../api-error.js";

/**
 * Translates PostgreSQL constraint errors
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresErrors {
    private static readonly UNIQUE_VIOLATION = "23505";
    private static readonly FOREIGN_KEY_VIOLATION = "23503";
    private static readonly CHECK_VIOLATION = "23514";

    /**
     * Translates user constraint errors
     *
     * @param error Error reported by PostgreSQL
     */
    static users(error: unknown): void {
        if (!(error instanceof DatabaseError)) {
            return;
        }

        const { code } = error;
        ApiError.handle([
            {
                condition: code === PostgresErrors.UNIQUE_VIOLATION,
                message: "El nombre de usuario ya está en uso",
                status: 409,
                apiError: API_ERROR.userUsernameAlreadyExists,
                cause: error
            }
        ]);
    }
}
