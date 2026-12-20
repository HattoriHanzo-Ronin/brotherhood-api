import pgPromise, { type ITask } from "pg-promise";
import type SquadCatsModel from "../../../squad-cats-model.js";
import type {
    SquadCat, SquadCatId, CreateSquadCatParams, DeleteSquadCatParams, GetAllSquadCatsParams, GetSquadCatParams, UpdateSquadCatParams
} from "../../../../types/squad-cats/squad-cats-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import SQUAD_CATS_COLUMNS from "./columns.js";

const { insert, update, projection } = SQUAD_CATS_COLUMNS;

/**
 * Default PostgreSQL squad cats model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultSquadCatsModel implements SquadCatsModel<ITask<unknown>> {
    getAll({ clientTx }: GetAllSquadCatsParams<ITask<unknown>>) {
        return clientTx.any<SquadCat>(`select ${projection} from squad_cats order by name`);
    }

    getById({ clientTx, id, lock }: GetSquadCatParams<ITask<unknown>>) {
        return clientTx.oneOrNone<SquadCatId>(`select id from squad_cats where id = $1${lock ? " for update" : ""}`, [id]);
    }

    insert({ clientTx, cat }: CreateSquadCatParams<ITask<unknown>>) {
        return clientTx.one<SquadCat>(PostgresClient.helpers().insert(cat, insert) + ` returning ${projection}`);
    }

    update({ clientTx, id, data }: UpdateSquadCatParams<ITask<unknown>>) {
        const statement = Object.keys(data).length
            ? PostgresClient.helpers().update(data, update)
            : "update squad_cats set name = name";
        return clientTx.oneOrNone<SquadCat>(
            statement + pgPromise.as.format(" where id = $1", [id]) + ` returning ${projection}`
        );
    }

    delete({ clientTx, id }: DeleteSquadCatParams<ITask<unknown>>) {
        return clientTx.oneOrNone<SquadCatId>("delete from squad_cats where id = $1 returning id", [id]);
    }
}
