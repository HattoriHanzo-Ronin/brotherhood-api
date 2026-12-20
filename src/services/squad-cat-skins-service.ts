import type { SquadCatSkin, SquadCatSkinId, GetAllSquadCatSkinsParams, SquadCatSkinsByCatsParams, GetSquadCatSkinParams, CreateSquadCatSkinParams, UpdateSquadCatSkinParams, DeleteSquadCatSkinParams } from "../types/squad-cat-skins/squad-cat-skins-model.js";

export default interface SquadCatSkinsService<Transaction> {
    /**
     * Returns available skins
     *
     * @param params.clientTx Transaction client
     * @returns Skin catalog
     */
    getAll(params: GetAllSquadCatSkinsParams<Transaction>): Promise<SquadCatSkin[]>;

    /**
     * Returns the skins of the supplied cats
     *
     * @param params.clientTx Transaction client
     * @param params.catIds Cat identifiers
     * @returns Cat skins
     */
    getByCats(params: SquadCatSkinsByCatsParams<Transaction>): Promise<SquadCatSkin[]>;

    /**
     * Returns a skin by identifier
     *
     * @param params.clientTx Transaction client
     * @param params.id Skin identifier
     * @param [params.lock] Locks the skin against concurrent writes
     * @returns Skin
     */
    getById(params: GetSquadCatSkinParams<Transaction>): Promise<SquadCatSkin>;

    /**
     * Creates a cat skin
     *
     * @param params.clientTx Transaction client
     * @param params.skin Cat identifier, name and attack percentage
     * @returns Created skin
     */
    create(params: CreateSquadCatSkinParams<Transaction>): Promise<SquadCatSkin>;

    /**
     * Updates a cat skin
     *
     * @param params.clientTx Transaction client
     * @param params.id Skin identifier
     * @param params.data Fields to update
     * @returns Updated skin
     */
    update(params: UpdateSquadCatSkinParams<Transaction>): Promise<SquadCatSkin>;

    /**
     * Deletes a cat skin
     *
     * @param params.clientTx Transaction client
     * @param params.id Skin identifier
     * @returns Deleted identifier
     */
    delete(params: DeleteSquadCatSkinParams<Transaction>): Promise<SquadCatSkinId>;
}
