import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import type { IDatabase, ITask } from "pg-promise";
import REFRESH_TOKENS_COLUMNS from "./columns.js";
import type { DeleteRefreshTokenParams, InsertRefreshTokenParams, RefreshToken } from "../../../../types/refresh-tokens/refresh-tokens-model.js";
import type RefreshTokensModel from "../../../refresh-tokens-model.js";

/**
 * Default PostgreSQL refresh tokens model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultRefreshTokensModel implements RefreshTokensModel<ITask<unknown>> {
    constructor(private readonly db: IDatabase<unknown>) {}

    insert({ refreshToken, clientTx }: InsertRefreshTokenParams<ITask<unknown>>) {
        return (clientTx ?? this.db).none(
            PostgresClient.helpers().insert(refreshToken, REFRESH_TOKENS_COLUMNS.insert)
        );
    }

    delete({ token, clientTx }: DeleteRefreshTokenParams<ITask<unknown>>) {
        return (clientTx ?? this.db).oneOrNone<Pick<RefreshToken, "user_id">>(
            `delete from refresh_tokens
             where token = encode(digest($1, 'sha256'), 'hex')
             returning user_id`,
            [token]
        );
    }
}
