import pgPromise, { type ITask } from "pg-promise";
import type CvzEventsModel from "../../../cvz-events-model.js";
import type { CvzEvent, CvzEventTransaction, GetCvzEventParams, CreateCvzEventParams, UpdateCvzEventParams } from "../../../../types/cvz-events/cvz-events-model.js";
import PostgresClient from "../../../../utils/connection/postgres/postgres-client.js";
import CVZ_EVENTS_COLUMNS from "./columns.js";

const { projection, insert, update } = CVZ_EVENTS_COLUMNS;

/**
 * Default PostgreSQL CVZ events model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzEventsModel implements CvzEventsModel<ITask<unknown>> {
    getAll({ clientTx }: CvzEventTransaction<ITask<unknown>>) {
        return clientTx.any<CvzEvent>(`select ${projection} from events order by start_date, name, id`);
    }

    getById({ id, clientTx }: GetCvzEventParams<ITask<unknown>>) {
        return clientTx.oneOrNone<CvzEvent>(`select ${projection} from events where id = $1 for update`, [id]);
    }

    insert({ event, clientTx }: CreateCvzEventParams<ITask<unknown>>) {
        return clientTx.one<CvzEvent>(PostgresClient.helpers().insert(event, insert) + ` returning ${projection}`);
    }

    update({ id, data, clientTx }: UpdateCvzEventParams<ITask<unknown>>) {
        return clientTx.oneOrNone<CvzEvent>(PostgresClient.helpers().update(data, update) +
            pgPromise.as.format(` where id = $1 returning ${projection}`, [id]));
    }
}
