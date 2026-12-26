import type { ForumCategoryData, UpdateForumCategoryData } from "../../../../types/forum-categories/forum-categories-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "forum_categories";
const DATA_COLUMNS = [{ name: "group_id" }, { name: "name" }, { name: "description" }, { name: "position" }, { name: "admin_only_threads" }];
const BASIC_INFO = createColumnSet([{ name: "id" }, ...DATA_COLUMNS], TABLE);
const FORUM_CATEGORIES_COLUMNS = {
    basicInfo: BASIC_INFO,
    insert: createColumnSet<ForumCategoryData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<UpdateForumCategoryData>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE)
};

export default FORUM_CATEGORIES_COLUMNS;
