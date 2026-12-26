import pgPromise, { type ITask } from "pg-promise";
import type ForumGroupsModel from "../../../forum-groups-model.js";
import type { ForumGroup, ForumGroupId, GetAllForumGroupsParams, GetForumGroupParams, CreateForumGroupParams, UpdateForumGroupParams, DeleteForumGroupParams } from "../../../../types/forum-groups/forum-groups-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import FORUM_GROUPS_COLUMNS from "./columns.js";

const { basicInfo, insert, update } = FORUM_GROUPS_COLUMNS;

/**
 * Default PostgreSQL forum groups model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultForumGroupsModel implements ForumGroupsModel<ITask<unknown>> {
    getAll({ clientTx }: GetAllForumGroupsParams<ITask<unknown>>) {
        return clientTx.any<ForumGroup>(`select ${basicInfo.names} from forum_groups order by position, name, id`);
    }

    getById({ clientTx, id, lock }: GetForumGroupParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumGroup>(`select ${basicInfo.names} from forum_groups where id = $1${lock ? " for update" : ""}`, [id]);
    }

    insert({ clientTx, group }: CreateForumGroupParams<ITask<unknown>>) {
        return clientTx.one<ForumGroup>(PostgresClient.helpers().insert(group, insert) + ` returning ${basicInfo.names}`);
    }

    update({ clientTx, id, data }: UpdateForumGroupParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumGroup>(PostgresClient.helpers().update(data, update) + pgPromise.as.format(` where id = $1 returning ${basicInfo.names}`, [id]));
    }

    delete({ clientTx, id }: DeleteForumGroupParams<ITask<unknown>>) {
        return clientTx.oneOrNone<ForumGroupId>("delete from forum_groups where id = $1 returning id", [id]);
    }
}
