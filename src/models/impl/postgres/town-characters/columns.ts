import type { TownCharacterData } from "../../../../types/town-characters/town-characters-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "town_characters";
const TOWN_CHARACTERS_COLUMNS = {
    basicInfo: createColumnSet([{ name: "id" }, { name: "name" }], TABLE),
    insert: createColumnSet<TownCharacterData>([{ name: "name" }], TABLE)
};

export default TOWN_CHARACTERS_COLUMNS;
