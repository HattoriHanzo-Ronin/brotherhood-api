import type { ChangedDataVersionsParams, DataVersion, DataVersionId, DataVersions } from "../types/data-versions/data-versions-model.js";

export default interface DataVersionsFacade<Transaction> {
    /**
     * Returns the stored version of a collection
     *
     * @param params.id Collection identifier
     * @param params.clientTx Transaction client
     * @returns Collection version
     */
    getById(params: DataVersionId<Transaction>): Promise<Pick<DataVersion, "version">>;

    /**
     * Returns supported collection versions changed in the supplied transaction
     *
     * @param params.clientTx Transaction client
     * @returns Changed collection versions
     */
    getChanged(params: ChangedDataVersionsParams<Transaction>): Promise<DataVersions>;
}
