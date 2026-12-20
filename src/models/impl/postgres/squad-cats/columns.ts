import pgPromise from "pg-promise";
import type { SquadCatData } from "../../../../types/squad-cats/squad-cats-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "squad_cats";
const DATA_COLUMNS = [
    { name: "name" }, { name: "rarity", cast: "squad_cat_rarity" }, { name: "attack" },
    { name: "attack_speed" }, { name: "critical_chance" }, { name: "attack_range" }
];
const NUMERIC_COLUMNS = new Set(["attack_speed", "critical_chance"]);
const SQUAD_CATS_COLUMNS = {
    insert: createColumnSet<SquadCatData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<Partial<SquadCatData>>(
        DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE
    ),
    projection: [{ name: "id" }, ...DATA_COLUMNS].map(({ name }) => {
        const column = pgPromise.as.name(name);
        return NUMERIC_COLUMNS.has(name) ? `${column}::float8 as ${column}` : column;
    }).join(", ")
};

export default SQUAD_CATS_COLUMNS;
