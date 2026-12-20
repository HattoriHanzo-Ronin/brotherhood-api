import type {
    SquadCat, SquadCatId, CreateSquadCatParams, DeleteSquadCatParams, GetAllSquadCatsParams, GetSquadCatParams, UpdateSquadCatParams
} from "../types/squad-cats/squad-cats-model.js";

export default interface SquadCatsModel<Transaction> {
    /**
     * Returns cats ordered by name
     *
     * @param params.clientTx Transaction client
     * @returns Squad cats
     */
    getAll(params: GetAllSquadCatsParams<Transaction>): Promise<SquadCat[]>;

    /**
     * Returns a cat identifier, optionally locking the row against deletion
     *
     * @param params.clientTx Transaction client
     * @param params.id Cat identifier
     * @param params.lock Lock the row for an image upload
     * @returns Cat identifier or null when it does not exist
     */
    getById(params: GetSquadCatParams<Transaction>): Promise<SquadCatId | null>;

    /**
     * Inserts a squad cat
     *
     * @param params.clientTx Transaction client
     * @param params.cat Cat data
     * @returns Created squad cat
     */
    insert(params: CreateSquadCatParams<Transaction>): Promise<SquadCat>;

    /**
     * Updates a cat and locks its row during the transaction
     *
     * @param params.clientTx Transaction client
     * @param params.id Cat identifier
     * @param params.data Cat data to update
     * @returns Updated cat or null when it does not exist
     */
    update(params: UpdateSquadCatParams<Transaction>): Promise<SquadCat | null>;

    /**
     * Deletes a cat and its associated skills
     *
     * @param params.clientTx Transaction client
     * @param params.id Cat identifier
     * @returns Deleted identifier or null when it does not exist
     */
    delete(params: DeleteSquadCatParams<Transaction>): Promise<SquadCatId | null>;
}
