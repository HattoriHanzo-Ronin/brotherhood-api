import type { ChangedDataVersionsParams, DataVersion, DataVersionId } from "../types/data-versions/data-versions-model.js";

export default interface DataVersionsModel<Transaction> {
    /**
     * Returns the stored version of a collection
     *
     * @param params.id Collection identifier
     * @param params.clientTx Transaction client for a consistent read
     * @returns Collection version
     */
    getById(params: DataVersionId<Transaction>): Promise<Pick<DataVersion, "version">>;

    /**
     * Returns versions updated by the current transaction
     *
     * @param params.clientTx Transaction client
     * @returns Changed collection versions
     */
    getChanged(params: ChangedDataVersionsParams<Transaction>): Promise<DataVersion[]>;
}
