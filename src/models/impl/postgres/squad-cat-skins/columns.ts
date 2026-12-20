import pgPromise from "pg-promise";
import type { SquadCatSkinData, UpdateSquadCatSkinData } from "../../../../types/squad-cat-skins/squad-cat-skins-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "squad_cat_skins";
const DATA_COLUMNS = [{ name: "cat_id" }, { name: "name" }, { name: "attack_percentage" }];
const SQUAD_CAT_SKINS_COLUMNS = {
    insert: createColumnSet<SquadCatSkinData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<UpdateSquadCatSkinData>(DATA_COLUMNS.filter(({ name }) => name !== "cat_id").map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE),
    projection: [{ name: "id" }, ...DATA_COLUMNS].map(({ name }) => {
        const column = pgPromise.as.name(name);
        return name === "attack_percentage" ? `${column}::float8 as ${column}` : column;
    }).join(", ")
};

export default SQUAD_CAT_SKINS_COLUMNS;
