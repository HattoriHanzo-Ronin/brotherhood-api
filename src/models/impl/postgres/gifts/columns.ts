import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";
import type { GiftData } from "../../../../types/gifts/gifts-model.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "gifts";
const DATA_COLUMNS = [{ name: "name" }, { name: "gems" }, { name: "gold" }];
const GIFTS_COLUMNS = {
    basicInfo: createColumnSet([{ name: "id" }, ...DATA_COLUMNS], TABLE),
    insert: createColumnSet<GiftData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<Partial<GiftData>>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE)
};

export default GIFTS_COLUMNS;
