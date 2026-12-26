import pgPromise, { type ITask } from "pg-promise";
import type ForumThreadsModel from "../../../forum-threads-model.js";
import type { ForumThread, ForumThreadId, GetAllForumThreadsParams, GetForumThreadParams, CreateForumThreadParams, UpdateForumThreadParams, DeleteForumThreadParams, ForumThreadDetails, CountForumThreadsParams, GetForumThreadDetailsParams, LockForumThreadsByCategoriesParams } from "../../../../types/forum-threads/forum-threads-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import FORUM_THREADS_COLUMNS from "./columns.js";
import FORUM_THREAD_SORT from "../../../../config/forum.js";

const { basicInfo, insert, update, projection } = FORUM_THREADS_COLUMNS;

/**
 * Default PostgreSQL forum threads model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumThreadsModel implements ForumThreadsModel<ITask<unknown>> {
    private static readonly COMBINING_MARKS = "[\u0300-\u036f]";
    private static readonly LIST_FILTER = `($1::uuid is null or category_id = $1) and ($2::text is null or
        strpos(lower(regexp_replace(normalize(title, NFD), '${DefaultForumThreadsModel.COMBINING_MARKS}', '', 'g')),
        lower(regexp_replace(normalize($2::text, NFD), '${DefaultForumThreadsModel.COMBINING_MARKS}', '', 'g'))) > 0)`;

    async lockByCategories({ clientTx, categoryIds }: LockForumThreadsByCategoriesParams<ITask<unknown>>) {
        if (!categoryIds.length) {
            return [];
        }

        return clientTx.any<ForumThreadId>("select id from forum_threads where category_id in ($1:list) order by id for update", [categoryIds]);
    }

    getAll({ clientTx, category_id, search, sort, page, limit }: GetAllForumThreadsParams<ITask<unknown>>) {
        const order = sort === FORUM_THREAD_SORT.createdAt ? "created_at" : "last_activity_at";
        return clientTx.any<ForumThreadDetails>(`select ${projection} from forum_threads where ${DefaultForumThreadsModel.LIST_FILTER} order by ${order} desc nulls last, id desc limit $3 offset $4`, [category_id ?? null, search || null, limit, (page - 1) * limit]);
    }

    getById({ clientTx, id, lock }: GetForumThreadParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumThread>(`select ${basicInfo.names} from forum_threads where id = $1${lock ? " for update" : ""}`, [id]);
    }

    getDetails({ clientTx, id }: GetForumThreadDetailsParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumThreadDetails>(`select ${projection} from forum_threads where id = $1`, [id]);
    }

    async count({ clientTx, category_id, search }: CountForumThreadsParams<ITask<unknown>>) {
        const { total } = await clientTx.one<{ total: number }>(`select count(*)::int as total from forum_threads where ${DefaultForumThreadsModel.LIST_FILTER}`, [category_id ?? null, search || null]);
        return total;
    }

    insert({ clientTx, thread }: CreateForumThreadParams<ITask<unknown>>) {
        return clientTx.one<ForumThread>(PostgresClient.helpers().insert(thread, insert) + ` returning ${basicInfo.names}`);
    }

    update({ clientTx, id, data }: UpdateForumThreadParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumThread>(PostgresClient.helpers().update(data, update) + pgPromise.as.format(` where id = $1 returning ${basicInfo.names}`, [id]));
    }

    delete({ clientTx, id }: DeleteForumThreadParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumThreadId>("delete from forum_threads where id = $1 returning id", [id]);
    }
}
