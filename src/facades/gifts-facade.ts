import type { Gift, GiftId } from "../types/gifts/gifts-model.js";
import type { CreateGiftFacadeParams, UpdateGiftFacadeParams, GiftsResponse } from "../types/gifts/gifts-facade.js";

export default interface GiftsFacade {
    /**
     * Returns the shared gift catalog
     *
     * @returns Catalog version and available gifts
     */
    getAll(): Promise<GiftsResponse>;

    /**
     * Creates a shared gift
     *
     * @param params.gift Name and costs
     * @returns Created gift
     */
    create(params: CreateGiftFacadeParams): Promise<Gift>;

    /**
     * Updates shared gift fields
     *
     * @param params.id Gift identifier
     * @param params.data Fields to update
     * @returns Updated gift
     */
    update(params: UpdateGiftFacadeParams): Promise<Gift>;

    /**
     * Deletes a shared gift and its associations
     *
     * @param params.id Gift identifier
     * @returns Deleted identifier
     */
    delete(params: GiftId): Promise<GiftId>;
}
