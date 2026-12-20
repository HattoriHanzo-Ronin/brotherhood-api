import PostgresDbUtils from "../../../../utils/postgres-db-utils.js";
import type { CharacterGiftInsert } from "../../../../types/character-gifts/character-gifts-model.js";

const { createColumnSet } = PostgresDbUtils;
const TABLE = "character_gifts";
const GIFT_COLUMNS = [{ name: "character_id" }, { name: "gift_id" }, { name: "friendship_points" }];
const CHARACTER_GIFTS_COLUMNS = {
    basicInfo: createColumnSet(GIFT_COLUMNS, TABLE),
    insert: createColumnSet<CharacterGiftInsert>(GIFT_COLUMNS, TABLE)
};

export default CHARACTER_GIFTS_COLUMNS;
