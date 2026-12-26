import type { ForumGroupData, UpdateForumGroupData } from "../../../../types/forum-groups/forum-groups-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "forum_groups";
const DATA_COLUMNS = [{ name: "name" }, { name: "position" }];
const BASIC_INFO = createColumnSet([{ name: "id" }, ...DATA_COLUMNS], TABLE);
const FORUM_GROUPS_COLUMNS = {
    basicInfo: BASIC_INFO,
    insert: createColumnSet<ForumGroupData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<UpdateForumGroupData>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE)
};

export default FORUM_GROUPS_COLUMNS;
