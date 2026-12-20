import CVZ_EVENTS_COLUMNS from "../cvz-events/columns.js";
import type { TownCharacterData } from "../../../../types/town-characters/town-characters-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "town_characters";
const DATA_COLUMNS = [{ name: "name" }, { name: "event_id" }];
const BASIC_COLUMNS = createColumnSet([{ name: "id" }, ...DATA_COLUMNS], TABLE);
const TOWN_CHARACTERS_COLUMNS = {
    projection: `${BASIC_COLUMNS.names}, (select ${CVZ_EVENTS_COLUMNS.jsonProjection} from events where events.id = town_characters.event_id) as event`,
    insert: createColumnSet<TownCharacterData>([{ name: "name" }, { name: "event_id", def: null }], TABLE),
    update: createColumnSet<Partial<TownCharacterData>>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE)
};

export default TOWN_CHARACTERS_COLUMNS;
