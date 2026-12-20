import type { CvzEventData, CvzEventId } from "./cvz-events-model.js";

export type CreateCvzEventFacadeParams = { event: CvzEventData };
export type UpdateCvzEventFacadeParams = CvzEventId & { data: Partial<CvzEventData> };
