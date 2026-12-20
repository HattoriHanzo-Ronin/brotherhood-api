import type GiftsService from "../gifts-service.js";
import type { GiftsServiceDependencies } from "../../types/gifts/default-gifts-service.js";
import type { GetAllGiftsParams, GiftsByIdParams, CreateGiftParams, UpdateGiftParams, DeleteGiftParams } from "../../types/gifts/gifts-model.js";
import ApiError from "../../utils/error/api-error.js";
import API_ERROR from "../../config/errors.js";

/**
 * Default shared gifts service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultGiftsService<Transaction> implements GiftsService<Transaction> {
    constructor(private readonly dependencies: GiftsServiceDependencies<Transaction>) {}

    getAll(params: GetAllGiftsParams<Transaction>) {
        return this.dependencies.giftsModel.getAll(params);
    }

    getByIds(params: GiftsByIdParams<Transaction>) {
        return this.dependencies.giftsModel.getByIds(params);
    }

    async create(params: CreateGiftParams<Transaction>) {
        try {
            return await this.dependencies.giftsModel.insert(params);
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async update(params: UpdateGiftParams<Transaction>) {
        try {
            const gift = await this.dependencies.giftsModel.update(params);
            if (!gift) {
                this.notFound();
            }

            return gift;
        } catch (error) {
            this.dependencies.entityError(error);
            throw error;
        }
    }

    async delete(params: DeleteGiftParams<Transaction>) {
        const gift = await this.dependencies.giftsModel.delete(params);
        if (!gift) {
            this.notFound();
        }

        return gift;
    }

    private notFound(): never {
        throw new ApiError(404, API_ERROR.giftNotFound, "El regalo no existe");
    }
}
