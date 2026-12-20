import pgPromise, { type ITask } from "pg-promise";
import type SquadCatSkinsModel from "../../../squad-cat-skins-model.js";
import type { SquadCatSkin, SquadCatSkinId, GetAllSquadCatSkinsParams, SquadCatSkinsByCatsParams, GetSquadCatSkinParams, CreateSquadCatSkinParams, UpdateSquadCatSkinParams, DeleteSquadCatSkinParams } from "../../../../types/squad-cat-skins/squad-cat-skins-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import SQUAD_CAT_SKINS_COLUMNS from "./columns.js";

const { insert, update, projection } = SQUAD_CAT_SKINS_COLUMNS;

/**
 * Default PostgreSQL squad cat skins model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatSkinsModel implements SquadCatSkinsModel<ITask<unknown>> {
    getAll({ clientTx }: GetAllSquadCatSkinsParams<ITask<unknown>>) {
        return clientTx.any<SquadCatSkin>(`select ${projection} from squad_cat_skins order by cat_id, name`);
    }

    async getByCats({ clientTx, catIds }: SquadCatSkinsByCatsParams<ITask<unknown>>) {
        if (!catIds.length) {
            return [];
        }

        return clientTx.any<SquadCatSkin>(`select ${projection} from squad_cat_skins where cat_id in ($1:list) order by cat_id, name`, [catIds]);
    }

    getById({ clientTx, id, lock }: GetSquadCatSkinParams<ITask<unknown>>) {
        return clientTx.oneOrNone<SquadCatSkin>(`select ${projection} from squad_cat_skins where id = $1${lock ? " for update" : ""}`, [id]);
    }

    insert({ clientTx, skin }: CreateSquadCatSkinParams<ITask<unknown>>) {
        return clientTx.one<SquadCatSkin>(PostgresClient.helpers().insert(skin, insert) + ` returning ${projection}`);
    }

    update({ clientTx, id, data }: UpdateSquadCatSkinParams<ITask<unknown>>) {
        return clientTx.oneOrNone<SquadCatSkin>(PostgresClient.helpers().update(data, update) +
            pgPromise.as.format(` where id = $1 returning ${projection}`, [id]));
    }

    delete({ clientTx, id }: DeleteSquadCatSkinParams<ITask<unknown>>) {
        return clientTx.oneOrNone<SquadCatSkinId>("delete from squad_cat_skins where id = $1 returning id", [id]);
    }
}
