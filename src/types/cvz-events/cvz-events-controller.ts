import type { RequestHandler } from "express";
import type CvzEventsFacade from "../../facades/cvz-events-facade.js";
import type { CvzEvent, CvzEventData, CvzEventId } from "./cvz-events-model.js";

export type CvzEventsControllerDependencies = { cvzEventsFacade: CvzEventsFacade };
export type ListCvzEventsHandler = RequestHandler<Record<string, never>, CvzEvent[]>;
export type CreateCvzEventHandler = RequestHandler<Record<string, never>, CvzEvent, CvzEventData>;
export type UpdateCvzEventHandler = RequestHandler<CvzEventId, CvzEvent, Partial<CvzEventData>>;
