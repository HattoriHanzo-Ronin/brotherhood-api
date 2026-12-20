import type { IDatabase, ITask } from "pg-promise";
import type CharacterGiftsModel from "../../../character-gifts-model.js";
import type { CreateCharacterGiftParams, UpdateCharacterGiftPointsParams, CharacterGift, CharacterGiftsByCharactersParams, DeleteMissingCharacterGiftsParams, UpsertCharacterGiftsParams } from "../../../../types/character-gifts/character-gifts-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import CHARACTER_GIFTS_COLUMNS from "./columns.js";

const { basicInfo, insert } = CHARACTER_GIFTS_COLUMNS;

/**
 * Default PostgreSQL character gifts model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCharacterGiftsModel implements CharacterGiftsModel<ITask<unknown>> {
    constructor(private readonly db: IDatabase<unknown>) {}

    async getByCharacters({ characterIds, clientTx }: CharacterGiftsByCharactersParams<ITask<unknown>>) {
        if (!characterIds.length) {
            return [];
        }

        return (clientTx ?? this.db).any<CharacterGift>(
            `select ${basicInfo.names}
             from character_gifts where character_id in ($1:list) order by character_id, gift_id`,
            [characterIds]
        );
    }

    upsertMany({ clientTx, gifts }: UpsertCharacterGiftsParams<ITask<unknown>>) {
        return clientTx.any<CharacterGift>(
            PostgresClient.helpers().insert(gifts, insert) +
                ` on conflict (character_id, gift_id) do update set
                    friendship_points = excluded.friendship_points
                   returning ${basicInfo.names}`
        );
    }

    async deleteMissing({ clientTx, characterId, giftIds }: DeleteMissingCharacterGiftsParams<ITask<unknown>>) {
        await clientTx.none("delete from character_gifts where character_id = $1 and gift_id <> all($2::uuid[])", [characterId, giftIds]);
    }

    updatePoints({ clientTx, characterId, giftId, friendship_points }: UpdateCharacterGiftPointsParams<ITask<unknown>>) {
        return clientTx.oneOrNone<CharacterGift>(
            `update character_gifts set friendship_points = $3 where character_id = $1 and gift_id = $2 returning ${basicInfo.names}`,
            [characterId, giftId, friendship_points]
        );
    }

    insert({ clientTx, characterGift }: CreateCharacterGiftParams<ITask<unknown>>) {
        return clientTx.oneOrNone<CharacterGift>(PostgresClient.helpers().insert(characterGift, insert) +
            ` on conflict (character_id, gift_id) do nothing returning ${basicInfo.names}`);
    }
}
