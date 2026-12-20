import { SOCKET_ENTITY } from "../../config/constants.js";
import type DataVersionsFacade from "../data-versions-facade.js";
import type { DataVersionsFacadeDependencies } from "../../types/data-versions/default-data-versions-facade.js";
import type { DataVersions, DataVersionId, ChangedDataVersionsParams } from "../../types/data-versions/data-versions-model.js";

/**
 * Default collection versions facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultDataVersionsFacade<Transaction> implements DataVersionsFacade<Transaction> {
    private readonly dataVersionsService: DataVersionsFacadeDependencies<Transaction>["dataVersionsService"];

    constructor({ dataVersionsService }: DataVersionsFacadeDependencies<Transaction>) {
        this.dataVersionsService = dataVersionsService;
    }

    getById(params: DataVersionId<Transaction>) {
        return this.dataVersionsService.getById(params);
    }

    async getChanged(params: ChangedDataVersionsParams<Transaction>) {
        const { users, gifts } = SOCKET_ENTITY;
        const versions: DataVersions = {};
        for (const { id, version } of await this.dataVersionsService.getChanged(params)) {
            if (id === users || id === gifts) {
                versions[id] = version;
            }
        }

        return versions;
    }
}
