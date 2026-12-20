import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "user_character_interactions";
const CHARACTER = createColumnSet([{ name: "character_id" }], TABLE);

const USER_CHARACTER_INTERACTIONS_COLUMNS = {
    basicInfo: `${CHARACTER.names},
                to_char(last_gift_date, 'YYYY-MM-DD') as last_gift_date,
                to_char(last_talk_date, 'YYYY-MM-DD') as last_talk_date`,
    insert: createColumnSet(
        [{ name: "user_id" }, { name: "character_id" }, { name: "last_gift_date" }, { name: "last_talk_date" }], TABLE
    )
};

export default USER_CHARACTER_INTERACTIONS_COLUMNS;
