import pgPromise, { type ITask } from "pg-promise";
import type ForumCategoriesModel from "../../../forum-categories-model.js";
import type { ForumCategory, ForumCategoryId, GetAllForumCategoriesParams, GetForumCategoryParams, CreateForumCategoryParams, UpdateForumCategoryParams, DeleteForumCategoryParams } from "../../../../types/forum-categories/forum-categories-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import FORUM_CATEGORIES_COLUMNS from "./columns.js";

const { basicInfo, insert, update } = FORUM_CATEGORIES_COLUMNS;

/**
 * Default PostgreSQL forum categories model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumCategoriesModel implements ForumCategoriesModel<ITask<unknown>> {
    getAll({ clientTx, group_id, lock }: GetAllForumCategoriesParams<ITask<unknown>>) {
        return clientTx.any<ForumCategory>(`select ${basicInfo.names} from forum_categories where ($1::uuid is null or group_id = $1) order by position, name, id${lock ? " for update" : ""}`, [group_id ?? null]);
    }

    getById({ clientTx, id, lock }: GetForumCategoryParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumCategory>(`select ${basicInfo.names} from forum_categories where id = $1${lock ? " for update" : ""}`, [id]);
    }

    insert({ clientTx, category }: CreateForumCategoryParams<ITask<unknown>>) {
        return clientTx.one<ForumCategory>(PostgresClient.helpers().insert(category, insert) + ` returning ${basicInfo.names}`);
    }

    update({ clientTx, id, data }: UpdateForumCategoryParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumCategory>(PostgresClient.helpers().update(data, update) + pgPromise.as.format(` where id = $1 returning ${basicInfo.names}`, [id]));
    }

    delete({ clientTx, id }: DeleteForumCategoryParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumCategoryId>("delete from forum_categories where id = $1 returning id", [id]);
    }
}
