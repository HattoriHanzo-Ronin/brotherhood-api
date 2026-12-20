import pgPromise, { type ITask } from "pg-promise";
import type GiftsModel from "../../../gifts-model.js";
import type { Gift, GiftId, GetAllGiftsParams, GiftsByIdParams, CreateGiftParams, UpdateGiftParams, DeleteGiftParams } from "../../../../types/gifts/gifts-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import GIFTS_COLUMNS from "./columns.js";

const { basicInfo, insert, update } = GIFTS_COLUMNS;

/**
 * Default PostgreSQL shared gifts model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultGiftsModel implements GiftsModel<ITask<unknown>> {
    getAll({ clientTx }: GetAllGiftsParams<ITask<unknown>>) {
        return clientTx.any<Gift>(`select ${basicInfo.names} from gifts order by name`);
    }

    async getByIds({ giftIds, clientTx, lock = false }: GiftsByIdParams<ITask<unknown>>) {
        if (!giftIds.length) {
            return [];
        }

        return clientTx.any<Gift>(`select ${basicInfo.names} from gifts where id in ($1:list) order by name${lock ? " for key share" : ""}`, [giftIds]);
    }

    insert({ gift, clientTx }: CreateGiftParams<ITask<unknown>>) {
        return clientTx.one<Gift>(PostgresClient.helpers().insert(gift, insert) + ` returning ${basicInfo.names}`);
    }

    update({ id, data, clientTx }: UpdateGiftParams<ITask<unknown>>) {
        return clientTx.oneOrNone<Gift>(PostgresClient.helpers().update(data, update) +
            pgPromise.as.format(` where id = $1 returning ${basicInfo.names}`, [id]));
    }

    delete({ id, clientTx }: DeleteGiftParams<ITask<unknown>>) {
        return clientTx.oneOrNone<GiftId>("delete from gifts where id = $1 returning id", [id]);
    }
}
