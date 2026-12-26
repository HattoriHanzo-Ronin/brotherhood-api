import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";
import type { CvzClanMemberData, CreateCvzClanMember } from "../../../../types/cvz-clan-members/cvz-clan-members-model.js";

const { createColumnSet } = PostgresDbUtils;

const TABLE = "cvz_clan_members";
const DATA_COLUMNS = [{ name: "experience_contributed" }, { name: "is_officer" }, { name: "max_wave" }, { name: "max_power" }];
const CVZ_CLAN_MEMBERS_COLUMNS = {
    basicInfo: createColumnSet([{ name: "user_id" }, ...DATA_COLUMNS, { name: "last_updated" }, { name: "last_officer_date" }], TABLE),
    insert: createColumnSet<CreateCvzClanMember>([{ name: "user_id" }, ...DATA_COLUMNS], TABLE),
    update: createColumnSet<Partial<CvzClanMemberData>>(DATA_COLUMNS.map((column) => ({ ...column, skip: ({ value }) => value === undefined })), TABLE)
};

export default CVZ_CLAN_MEMBERS_COLUMNS;
