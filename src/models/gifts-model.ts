import type { Gift, GiftId, GetAllGiftsParams, GiftsByIdParams, CreateGiftParams, UpdateGiftParams, DeleteGiftParams } from "../types/gifts/gifts-model.js";

export default interface GiftsModel<Transaction> {
    /**
     * Returns the shared gift catalog
     *
     * @param params.clientTx Transaction client
     * @returns Available gifts
     */
    getAll(params: GetAllGiftsParams<Transaction>): Promise<Gift[]>;

    /**
     * Returns shared gifts by identifier
     *
     * @param params.giftIds Gift identifiers
     * @param params.clientTx Transaction client
     * @param [params.lock] Locks gifts against deletion
     * @returns Shared gifts
     */
    getByIds(params: GiftsByIdParams<Transaction>): Promise<Gift[]>;

    /**
     * Creates a shared gift
     *
     * @param params.gift Name and costs
     * @param params.clientTx Transaction client
     * @returns Created gift
     */
    insert(params: CreateGiftParams<Transaction>): Promise<Gift>;

    /**
     * Updates a shared gift
     *
     * @param params.id Gift identifier
     * @param params.data Fields to update
     * @param params.clientTx Transaction client
     * @returns Updated gift
     */
    update(params: UpdateGiftParams<Transaction>): Promise<Gift | null>;

    /**
     * Deletes a shared gift
     *
     * @param params.id Gift identifier
     * @param params.clientTx Transaction client
     * @returns Deleted identifier
     */
    delete(params: DeleteGiftParams<Transaction>): Promise<GiftId | null>;
}
