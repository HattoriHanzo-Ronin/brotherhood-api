import pgPromise, { type ITask } from "pg-promise";
import type ForumPostsModel from "../../../forum-posts-model.js";
import type { ForumPostId, GetAllForumPostsParams, GetForumPostParams, CreateForumPostParams, UpdateForumPostParams, DeleteForumPostParams, ForumPostDetails, GetInitialForumPostParams, CountForumPostsParams, GetForumPostIdsByThreadsParams } from "../../../../types/forum-posts/forum-posts-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import FORUM_POSTS_COLUMNS from "./columns.js";

const { insert, update, projection } = FORUM_POSTS_COLUMNS;

/**
 * Default PostgreSQL forum posts model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumPostsModel implements ForumPostsModel<ITask<unknown>> {
    async getIdsByThreads({ clientTx, threadIds }: GetForumPostIdsByThreadsParams<ITask<unknown>>) {
        if (!threadIds.length) {
            return [];
        }

        return clientTx.any<ForumPostId>("select id from forum_posts where thread_id in ($1:list)", [threadIds]);
    }

    getAll({ clientTx, thread_id, page, limit }: GetAllForumPostsParams<ITask<unknown>>) {
        return clientTx.any<ForumPostDetails>(`select ${projection} from forum_posts where thread_id = $1 order by is_initial desc, created_at, id limit $2 offset $3`, [thread_id, limit, (page - 1) * limit]);
    }

    getById({ clientTx, id, lock }: GetForumPostParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumPostDetails>(`select ${projection} from forum_posts where id = $1${lock ? " for update" : ""}`, [id]);
    }

    getInitial({ clientTx, thread_id }: GetInitialForumPostParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumPostDetails>(`select ${projection} from forum_posts where thread_id = $1 and is_initial`, [thread_id]);
    }

    async count({ clientTx, thread_id }: CountForumPostsParams<ITask<unknown>>) {
        const { total } = await clientTx.one<{ total: number }>("select count(*)::int as total from forum_posts where thread_id = $1", [thread_id]);
        return total;
    }

    insert({ clientTx, post }: CreateForumPostParams<ITask<unknown>>) {
        return clientTx.one<ForumPostDetails>(PostgresClient.helpers().insert(post, insert) + ` returning ${projection}`);
    }

    update({ clientTx, id, data }: UpdateForumPostParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumPostDetails>(PostgresClient.helpers().update(data, update) + pgPromise.as.format(`, updated_at = CURRENT_TIMESTAMP where id = $1 returning ${projection}`, [id]));
    }

    delete({ clientTx, id }: DeleteForumPostParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumPostId>("delete from forum_posts where id = $1 returning id", [id]);
    }
}
