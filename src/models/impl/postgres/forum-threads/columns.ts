import type { ForumThreadData, UpdateForumThreadData } from "../../../../types/forum-threads/forum-threads-model.js";
import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "forum_threads";
const DATA_COLUMNS = [{ name: "category_id" }, { name: "title" }, { name: "is_locked" }];
const BASIC_INFO = createColumnSet([{ name: "id" }, ...DATA_COLUMNS], TABLE);
const FORUM_THREADS_COLUMNS = {
    basicInfo: BASIC_INFO,
    insert: createColumnSet<ForumThreadData>(DATA_COLUMNS, TABLE),
    update: createColumnSet<UpdateForumThreadData>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE),
    projection: BASIC_INFO.names + ", (select json_build_object('id', u.id, 'username', u.username) from forum_posts p join users u on u.id = p.user_id where p.thread_id = forum_threads.id and p.is_initial) as author" +
        ", (select p.created_at from forum_posts p where p.thread_id = forum_threads.id and p.is_initial) as created_at" +
        ", (select max(p.created_at) from forum_posts p where p.thread_id = forum_threads.id) as last_activity_at" +
        ", (select count(*)::int from forum_posts p where p.thread_id = forum_threads.id) as post_count"
};

export default FORUM_THREADS_COLUMNS;
