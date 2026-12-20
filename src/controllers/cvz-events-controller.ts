import type { CvzEventsControllerDependencies, ListCvzEventsHandler, CreateCvzEventHandler, UpdateCvzEventHandler } from "../types/cvz-events/cvz-events-controller.js";
import CvzEventsSchema from "../schemas/cvz-events-schema.js";
import idSchema from "../schemas/common/id-schema.js";
import ZodUtils from "../utils/zod-utils.js";

const { validateData } = ZodUtils;

/**
 * CVZ events controller
 *
 * @author HattoriHanzo-Ronin
 */
export default class CvzEventsController {
    private readonly cvzEventsFacade: CvzEventsControllerDependencies["cvzEventsFacade"];

    constructor({ cvzEventsFacade }: CvzEventsControllerDependencies) {
        this.cvzEventsFacade = cvzEventsFacade;
    }

    getAll: ListCvzEventsHandler = async (_req, res) => {
        res.json(await this.cvzEventsFacade.getAll());
    };

    create: CreateCvzEventHandler = async ({ body }, res) => {
        const event = validateData(body, CvzEventsSchema.getCreateSchema());
        res.status(201).json(await this.cvzEventsFacade.create({ event }));
    };

    update: UpdateCvzEventHandler = async ({ params, body }, res) => {
        const { id } = validateData(params, idSchema);
        const data = validateData(body, CvzEventsSchema.getUpdateSchema());
        res.json(await this.cvzEventsFacade.update({ id, data }));
    };
}
