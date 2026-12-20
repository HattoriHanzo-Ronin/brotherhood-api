import type CvzEventsService from "../cvz-events-service.js";
import type { CvzEventsServiceDependencies } from "../../types/cvz-events/default-cvz-events-service.js";
import type { CvzEventTransaction, GetCvzEventParams, CreateCvzEventParams, UpdateCvzEventParams } from "../../types/cvz-events/cvz-events-model.js";
import API_ERROR from "../../config/errors.js";
import ApiError from "../../utils/error/api-error.js";

/**
 * Default CVZ events service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultCvzEventsService<Transaction> implements CvzEventsService<Transaction> {
    private readonly cvzEventsModel: CvzEventsServiceDependencies<Transaction>["cvzEventsModel"];

    constructor({ cvzEventsModel }: CvzEventsServiceDependencies<Transaction>) {
        this.cvzEventsModel = cvzEventsModel;
    }

    getAll(params: CvzEventTransaction<Transaction>) {
        return this.cvzEventsModel.getAll(params);
    }

    async getById(params: GetCvzEventParams<Transaction>) {
        const event = await this.cvzEventsModel.getById(params);
        if (!event) {
            this.notFound();
        }

        return event;
    }

    create(params: CreateCvzEventParams<Transaction>) {
        return this.cvzEventsModel.insert(params);
    }

    async update(params: UpdateCvzEventParams<Transaction>) {
        const updated = await this.cvzEventsModel.update(params);
        if (!updated) {
            this.notFound();
        }

        return updated;
    }

    private notFound(): never {
        throw new ApiError({ message: "El evento no existe", status: 404, apiError: API_ERROR.cvzEventNotFound });
    }
}
