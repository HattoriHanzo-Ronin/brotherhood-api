import type { CvzEvent, CvzEventTransaction, GetCvzEventParams, CreateCvzEventParams, UpdateCvzEventParams } from "../types/cvz-events/cvz-events-model.js";

export default interface CvzEventsModel<Transaction> {
    /**
     * Returns all events
     *
     * @param params.clientTx Transaction client
     * @returns Events with inclusive date boundaries
     */
    getAll(params: CvzEventTransaction<Transaction>): Promise<CvzEvent[]>;

    /**
     * Returns an event locked for updating
     *
     * @param params.id CVZ event identifier
     * @param params.clientTx Transaction client
     * @returns Event or null when absent
     */
    getById(params: GetCvzEventParams<Transaction>): Promise<CvzEvent | null>;

    /**
     * Creates an event
     *
     * @param params.event Name and inclusive start/end dates
     * @param params.clientTx Transaction client
     * @returns Created event
     */
    insert(params: CreateCvzEventParams<Transaction>): Promise<CvzEvent>;

    /**
     * Updates an event
     *
     * @param params.id CVZ event identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated event or null when absent
     */
    update(params: UpdateCvzEventParams<Transaction>): Promise<CvzEvent | null>;
}
