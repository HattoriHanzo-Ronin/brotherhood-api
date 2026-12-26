import type { ForumPostData, UpdateForumPostData } from "../../../../types/forum-posts/forum-posts-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "forum_posts";
const DATA_COLUMNS = [{ name: "thread_id" }, { name: "user_id" }, { name: "content" }, { name: "is_initial" }];
const BASIC_INFO = createColumnSet([{ name: "id" }, ...DATA_COLUMNS, { name: "created_at" }, { name: "updated_at" }], TABLE);
const FORUM_POSTS_COLUMNS = {
    insert: createColumnSet<ForumPostData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<UpdateForumPostData>(DATA_COLUMNS.filter(({ name }) => name === "content").map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE),
    projection: BASIC_INFO.names + ", (select json_build_object('id', u.id, 'username', u.username) from users u where u.id = forum_posts.user_id) as author"
};

export default FORUM_POSTS_COLUMNS;
