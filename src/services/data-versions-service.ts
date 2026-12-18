import type { ChangedDataVersionsParams, DataVersion, DataVersionId } from "../types/data-versions/data-versions-model.js";

export default interface DataVersionsService<Transaction> {
    /**
     * Returns the stored version of a collection
     *
     * @param params.id Collection identifier
     * @param params.clientTx Transaction client
     * @returns Collection version
     */
    getById(params: DataVersionId<Transaction>): Promise<Pick<DataVersion, "version">>;

    /**
     * Returns collection versions changed in the supplied transaction
     *
     * @param params.clientTx Transaction client
     * @returns Changed collection versions
     */
    getChanged(params: ChangedDataVersionsParams<Transaction>): Promise<DataVersion[]>;
}
