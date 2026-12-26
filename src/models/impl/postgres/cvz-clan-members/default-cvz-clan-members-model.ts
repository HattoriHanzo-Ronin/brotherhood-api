import pgPromise, { type ITask } from "pg-promise";
import type CvzClanMembersModel from "../../../cvz-clan-members-model.js";
import type { CvzClanMember, CreateCvzClanMemberParams, UpdateCvzClanMemberParams } from "../../../../types/cvz-clan-members/cvz-clan-members-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import CVZ_CLAN_MEMBERS_COLUMNS from "./columns.js";

const { basicInfo, insert, update } = CVZ_CLAN_MEMBERS_COLUMNS;

/**
 * Default PostgreSQL clan members model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzClanMembersModel implements CvzClanMembersModel<ITask<unknown>> {
    private static readonly RETURNING = basicInfo.columns.map(({ name }) => {
        const cast = ["experience_contributed", "max_power", "last_updated", "last_officer_date"].includes(name) ? "::text" : "";
        return `${pgPromise.as.name(name)}${cast}`;
    }).join(", ");

    insert({ member, clientTx }: CreateCvzClanMemberParams<ITask<unknown>>) {
        return clientTx.one<CvzClanMember>(PostgresClient.helpers().insert(member, insert) + ` returning ${DefaultCvzClanMembersModel.RETURNING}`);
    }

    update({ userId, data, clientTx }: UpdateCvzClanMemberParams<ITask<unknown>>) {
        return clientTx.oneOrNone<CvzClanMember>(PostgresClient.helpers().update(data, update) +
            pgPromise.as.format(` where user_id = $1 returning ${DefaultCvzClanMembersModel.RETURNING}`, [userId]));
    }
}
