import type CvzEventsModel from "../../models/cvz-events-model.js";

export type CvzEventsServiceDependencies<Transaction> = { cvzEventsModel: CvzEventsModel<Transaction> };
