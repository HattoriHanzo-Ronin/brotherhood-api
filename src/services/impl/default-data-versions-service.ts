import type DataVersionsService from "../data-versions-service.js";
import type { DataVersionsServiceDependencies } from "../../types/data-versions/default-data-versions-service.js";
import type { DataVersionId, ChangedDataVersionsParams } from "../../types/data-versions/data-versions-model.js";

/**
 * Default collection versions service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultDataVersionsService<Transaction> implements DataVersionsService<Transaction> {
    private readonly dataVersionsModel: DataVersionsServiceDependencies<Transaction>["dataVersionsModel"];

    constructor({ dataVersionsModel }: DataVersionsServiceDependencies<Transaction>) {
        this.dataVersionsModel = dataVersionsModel;
    }

    getById(params: DataVersionId<Transaction>) {
        return this.dataVersionsModel.getById(params);
    }

    getChanged(params: ChangedDataVersionsParams<Transaction>) {
        return this.dataVersionsModel.getChanged(params);
    }
}
