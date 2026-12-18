/**
 * Translates PostgreSQL constraint errors
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresErrors {
    private static readonly UNIQUE_VIOLATION = "23505";
    private static readonly FOREIGN_KEY_VIOLATION = "23503";
    private static readonly CHECK_VIOLATION = "23514";
}
