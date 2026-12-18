import pgPromise from "pg-promise";
import type { IDatabase, IHelpers } from "pg-promise";
import type { PostgresConnection } from "../../../types/utils/postgres-client.js";

/**
 * PostgreSQL client utilities
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresClient {
    private static readonly PGP = pgPromise();

    /**
     * Creates the PostgreSQL client
     *
     * @param params.dbHost PostgreSQL host
     * @param params.dbPort PostgreSQL port
     * @param params.dbUser Database user
     * @param params.dbName Database name
     * @param params.passDb Database password
     * @returns PostgreSQL client
     */
    static create({ dbHost, dbPort, dbUser, dbName, passDb }: PostgresConnection): IDatabase<unknown> {
        return PostgresClient.PGP({
            host: dbHost, port: dbPort, user: dbUser, database: dbName, password: passDb,
            keepAlive: true, keepAliveInitialDelayMillis: 10_000
        });
    }

    /**
     * Returns pg-promise helpers
     *
     * @returns SQL formatting helpers
     */
    static helpers(): IHelpers {
        return PostgresClient.PGP.helpers;
    }
}
