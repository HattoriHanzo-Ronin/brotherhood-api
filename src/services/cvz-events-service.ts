import type { CvzEvent, CvzEventTransaction, GetCvzEventParams, CreateCvzEventParams, UpdateCvzEventParams } from "../types/cvz-events/cvz-events-model.js";

export default interface CvzEventsService<Transaction> {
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
     * @returns Event
     */
    getById(params: GetCvzEventParams<Transaction>): Promise<CvzEvent>;

    /**
     * Creates an event
     *
     * @param params.event Name and inclusive start/end dates
     * @param params.clientTx Transaction client
     * @returns Created event
     */
    create(params: CreateCvzEventParams<Transaction>): Promise<CvzEvent>;

    /**
     * Updates an event
     *
     * @param params.id CVZ event identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated event
     */
    update(params: UpdateCvzEventParams<Transaction>): Promise<CvzEvent>;
}
