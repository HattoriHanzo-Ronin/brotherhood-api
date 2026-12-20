export type DataVersion = { id: string; version: string };
export type DataVersionId<Transaction> = Pick<DataVersion, "id"> & { clientTx: Transaction };
export type ChangedDataVersionsParams<Transaction> = { clientTx: Transaction };
export type DataVersions = Partial<Record<"users" | "gifts", string>>;
