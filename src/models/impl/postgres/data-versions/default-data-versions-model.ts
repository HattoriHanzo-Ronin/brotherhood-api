import type { ITask } from "pg-promise";
import type DataVersionsModel from "../../../data-versions-model.js";
import type { ChangedDataVersionsParams, DataVersion, DataVersionId } from "../../../../types/data-versions/data-versions-model.js";

/**
 * PostgreSQL data versions model
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultDataVersionsModel implements DataVersionsModel<ITask<unknown>> {
    getById({ id, clientTx }: DataVersionId<ITask<unknown>>) {
        return clientTx.one<Pick<DataVersion, "version">>("select version::text as version from data_versions where id = $1", [id]);
    }

    getChanged({ clientTx }: ChangedDataVersionsParams<ITask<unknown>>) {
        return clientTx.any<DataVersion>(
            "select id, version::text as version from data_versions where xmin = pg_current_xact_id_if_assigned()::xid"
        );
    }
}
