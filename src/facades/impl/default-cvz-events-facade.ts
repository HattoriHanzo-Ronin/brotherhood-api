import CvzEventsSchema from "../../schemas/cvz-events-schema.js";
import ZodUtils from "../../utils/zod-utils.js";
import type CvzEventsFacade from "../cvz-events-facade.js";
import type { CvzEventsFacadeDependencies } from "../../types/cvz-events/default-cvz-events-facade.js";
import type { CreateCvzEventFacadeParams, UpdateCvzEventFacadeParams } from "../../types/cvz-events/cvz-events-facade.js";

/**
 * Default CVZ events facade
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzEventsFacade<Transaction> implements CvzEventsFacade {
    constructor(private readonly dependencies: CvzEventsFacadeDependencies<Transaction>) {}

    getAll() {
        const { cvzEventsService, readSnapshot } = this.dependencies;
        return readSnapshot((clientTx) => cvzEventsService.getAll({ clientTx }));
    }

    create({ event }: CreateCvzEventFacadeParams) {
        const { cvzEventsService, tx } = this.dependencies;
        return tx((clientTx) => cvzEventsService.create({ event, clientTx }));
    }

    update({ id, data }: UpdateCvzEventFacadeParams) {
        const { cvzEventsService, tx } = this.dependencies;
        return tx(async (clientTx) => {
            const current = await cvzEventsService.getById({ id, clientTx });
            ZodUtils.validateData({ ...current, ...data }, CvzEventsSchema.getCreateSchema());
            return cvzEventsService.update({ id, data, clientTx });
        });
    }
}
