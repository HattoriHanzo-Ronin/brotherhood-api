import type { ITask } from "pg-promise";
import type UserCharacterInteractionsModel from "../../../user-character-interactions-model.js";
import type {
    UpsertUserCharacterInteractionParams,
    UserCharacterInteraction,
    UserCharacterInteractionsByCharactersParams
} from "../../../../types/user-character-interactions/user-character-interactions-model.js";
import USER_CHARACTER_INTERACTIONS_COLUMNS from "./columns.js";

const { basicInfo, insert } = USER_CHARACTER_INTERACTIONS_COLUMNS;

/**
 * Default PostgreSQL user character interactions model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUserCharacterInteractionsModel implements UserCharacterInteractionsModel<ITask<unknown>> {
    async getByCharacters({ userId, characterIds, clientTx }: UserCharacterInteractionsByCharactersParams<ITask<unknown>>) {
        if (!characterIds.length) {
            return [];
        }

        return clientTx.any<UserCharacterInteraction>(
            `select ${basicInfo} from user_character_interactions where user_id = $1 and character_id in ($2:list)`,
            [userId, characterIds]
        );
    }

    upsert({ clientTx, userId, characterId, data: { last_gift_date, last_talk_date } }: UpsertUserCharacterInteractionParams<ITask<unknown>>) {
        return clientTx.one<UserCharacterInteraction>(
            `insert into user_character_interactions (${insert.names}) values ($1, $2, $3, $4)
             on conflict (user_id, character_id) do update set
                 last_gift_date = coalesce(excluded.last_gift_date, user_character_interactions.last_gift_date),
                 last_talk_date = coalesce(excluded.last_talk_date, user_character_interactions.last_talk_date)
             returning ${basicInfo}`,
            [userId, characterId, last_gift_date, last_talk_date]
        );
    }
}
