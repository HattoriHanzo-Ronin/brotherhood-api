import type DataVersionsService from "../../services/data-versions-service.js";

export type DataVersionsFacadeDependencies<Transaction> = { dataVersionsService: DataVersionsService<Transaction> };
