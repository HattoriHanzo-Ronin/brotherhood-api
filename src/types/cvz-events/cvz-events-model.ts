export type CvzEvent = { id: string; name: string; start_date: string; end_date: string };
export type CvzEventId = Pick<CvzEvent, "id">;
export type CvzEventData = Omit<CvzEvent, "id">;
export type CvzEventTransaction<Transaction> = { clientTx: Transaction };
export type GetCvzEventParams<Transaction> = CvzEventId & CvzEventTransaction<Transaction>;
export type CreateCvzEventParams<Transaction> = CvzEventTransaction<Transaction> & { event: CvzEventData };
export type UpdateCvzEventParams<Transaction> = GetCvzEventParams<Transaction> & { data: Partial<CvzEventData> };
