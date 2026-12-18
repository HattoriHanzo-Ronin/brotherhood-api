import pgPromise from "pg-promise";
import type { ColumnSet, IColumnConfig, IColumnDescriptor } from "pg-promise";
import PostgresClient from "./connection/postgres/postgres-client.js";

/**
 * PostgreSQL database utilities
 *
 * @author HattoriHanzo-Ronin
 */
export default class PostgresDbUtils {
    /**
     * Skips unset values when building an update
     *
     * @param column Column value descriptor
     * @returns Whether to skip the column
     */
    static skipNullOrUndefined<T>({ value }: IColumnDescriptor<T>): boolean {
        return value == null;
    }

    /**
     * Builds aliased column names from a ColumnSet
     *
     * @param columnSet Column set
     * @param alias SQL table alias
     * @returns Aliased column names
     */
    static columnsWithAlias<T>({ columns }: ColumnSet<T>, alias: string): string {
        const aliasedTable = pgPromise.as.name(alias);
        return columns.map(({ name }) => `${aliasedTable}.${pgPromise.as.name(name)}`).join(", ");
    }

    /**
     * Creates a pg-promise ColumnSet for a database table
     *
     * @param columns Column definitions
     * @param table Database table name
     * @returns Configured ColumnSet
     */
    static createColumnSet<T>(columns: IColumnConfig<T>[], table: string): ColumnSet<T> {
        const { ColumnSet } = PostgresClient.helpers();
        return new ColumnSet(columns, { table });
    }
}
