import type { IDatabase, ITask } from "pg-promise";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import USER_ROLES_COLUMNS from "./columns.js";
import type { DeleteUserRolesParams, InsertUserRolesParams, UserRole, UsersByIdParams } from "../../../../types/user-roles/user-roles-model.js";
import type UserRolesModel from "../../../user-roles-model.js";

/**
 * Default PostgreSQL user roles model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUserRolesModel implements UserRolesModel<ITask<unknown>> {
    constructor(private readonly db: IDatabase<unknown>) {}

    async getByUsers({ usersId, clientTx }: UsersByIdParams<ITask<unknown>>) {
        if (!usersId.length) {
            return [];
        }

        return (clientTx ?? this.db).any<UserRole>("select * from user_roles where user_id IN ($1:list)", [
            usersId
        ]);
    }

    insertMany({ clientTx, userRoles }: InsertUserRolesParams<ITask<unknown>>) {
        return clientTx.any<UserRole>(
            PostgresClient.helpers().insert(userRoles, USER_ROLES_COLUMNS.insert) + " returning *"
        );
    }

    deleteByUser({ clientTx, userId }: DeleteUserRolesParams<ITask<unknown>>) {
        return clientTx.none("delete from user_roles where user_id = $1", [userId]);
    }
}
