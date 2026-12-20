import type { CvzEvent } from "../types/cvz-events/cvz-events-model.js";
import type { CreateCvzEventFacadeParams, UpdateCvzEventFacadeParams } from "../types/cvz-events/cvz-events-facade.js";

export default interface CvzEventsFacade {
    /**
     * Returns all events
     *
     * @returns Events with inclusive date boundaries
     */
    getAll(): Promise<CvzEvent[]>;

    /**
     * Creates an event
     *
     * @param params.event Name and inclusive start/end dates
     * @returns Created event
     */
    create(params: CreateCvzEventFacadeParams): Promise<CvzEvent>;

    /**
     * Updates an event
     *
     * @param params.id CVZ event identifier
     * @param params.data Fields to update
     * @returns Updated event
     */
    update(params: UpdateCvzEventFacadeParams): Promise<CvzEvent>;
}
