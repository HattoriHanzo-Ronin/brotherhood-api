import pgPromise from "pg-promise";
import type { CvzEventData } from "../../../../types/cvz-events/cvz-events-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "events";
const DATA_COLUMNS = [{ name: "name" }, { name: "start_date", cast: "date" }, { name: "end_date", cast: "date" }];
const BASIC_COLUMNS = createColumnSet([{ name: "id" }, { name: "name" }], TABLE);
const CVZ_EVENTS_COLUMNS = {
    insert: createColumnSet<CvzEventData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<Partial<CvzEventData>>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE),
    projection: BASIC_COLUMNS.names + ", " + DATA_COLUMNS.filter(({ cast }) => cast === "date").map(({ name }) => {
        const column = pgPromise.as.name(name);
        return `to_char(${column}, 'YYYY-MM-DD') as ${column}`;
    }).join(", "),
    jsonProjection: "json_build_object('id', events.id, 'name', events.name, 'start_date', to_char(events.start_date, 'YYYY-MM-DD'), 'end_date', to_char(events.end_date, 'YYYY-MM-DD'))"
};

export default CVZ_EVENTS_COLUMNS;
