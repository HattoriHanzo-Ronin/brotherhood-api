import type { Environment } from "../config/environment.js";

export type PostgresConnection = Pick<Environment, "dbHost" | "dbPort" | "dbUser" | "dbName"> & {
    passDb: string;
};
