import pgPromise from "pg-promise";
import type { IDatabase, ITask } from "pg-promise";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import USERS_COLUMNS from "./columns.js";
import type { GetAllUsersParams, InsertUserParams, PasswordCheckResult, UpdateUserParams, UserAuthentication, UserBasicInfo, UserCredentials, DeleteUserParams, GetUserByIdParams, UserId, UserPasswordCheck } from "../../../../types/users/users-model.js";
import type UsersModel from "../../../users-model.js";

const { basicInfo, authentication, insert, update } = USERS_COLUMNS;

/**
 * Default PostgreSQL users model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUsersModel implements UsersModel<ITask<unknown>> {
    private static readonly USER_INFO_COLUMNS = `${basicInfo.names},
        (select secondary.id from users as secondary where secondary.main_account_id = users.id) as secondary_account_id,
        (select jsonb_build_object(
            'last_updated', member.last_updated::text,
            'experience_contributed', member.experience_contributed::text,
            'is_officer', member.is_officer,
            'last_officer_date', member.last_officer_date::text,
            'max_wave', member.max_wave,
            'max_power', member.max_power::text
        ) from cvz_clan_members as member where member.user_id = users.id) as cvz_clan_data`;

    constructor(private readonly db: IDatabase<unknown>) {}

    getAll(params?: GetAllUsersParams<ITask<unknown>>) {
        return (params?.clientTx ?? this.db).any<UserBasicInfo>(`select ${DefaultUsersModel.USER_INFO_COLUMNS} from users`);
    }

    getById({ id, clientTx, lock }: GetUserByIdParams<ITask<unknown>>) {
        return (clientTx ?? this.db).oneOrNone<UserBasicInfo>(`select ${DefaultUsersModel.USER_INFO_COLUMNS} from users where id = $1${lock ? " for update" : ""}`, [
            id
        ]);
    }

    authenticate({ username, password }: UserCredentials) {
        return this.db.oneOrNone<UserAuthentication>(
            `select ${authentication.names} from users
             where username = $1 and password = crypt($2, password)`,
            [username, password]
        );
    }

    checkPassword({ id, password }: UserPasswordCheck) {
        return this.db.oneOrNone<PasswordCheckResult>(
            "select true from users where id = $1 and password = crypt($2, password)",
            [id, password]
        );
    }

    insert({ clientTx, user }: InsertUserParams<ITask<unknown>>) {
        return clientTx.one<UserBasicInfo>(
            PostgresClient.helpers().insert(user, insert) + ` returning ${DefaultUsersModel.USER_INFO_COLUMNS}`
        );
    }

    update({ clientTx, id, data }: UpdateUserParams<ITask<unknown>>) {
        return clientTx.oneOrNone<UserBasicInfo>(
            PostgresClient.helpers().update(data, update) + pgPromise.as.format(" where id = $1", [id]) +
                ` returning ${DefaultUsersModel.USER_INFO_COLUMNS}`
        );
    }

    delete({ id, clientTx }: DeleteUserParams<ITask<unknown>>) {
        return (clientTx ?? this.db).oneOrNone<UserId>(
            "delete from users where id = $1 returning id",
            [id]
        );
    }
}
