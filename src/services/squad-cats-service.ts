import type {
    SquadCat, SquadCatId, CreateSquadCatParams, DeleteSquadCatParams, GetAllSquadCatsParams, GetSquadCatParams, UpdateSquadCatParams
} from "../types/squad-cats/squad-cats-model.js";

export default interface SquadCatsService<Transaction> {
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
     * @returns Cat identifier
     */
    getById(params: GetSquadCatParams<Transaction>): Promise<SquadCatId>;

    /**
     * Creates a squad cat
     *
     * @param params.clientTx Transaction client
     * @param params.cat Cat data
     * @returns Created squad cat
     */
    create(params: CreateSquadCatParams<Transaction>): Promise<SquadCat>;

    /**
     * Updates a cat and locks its row during the transaction
     *
     * @param params.clientTx Transaction client
     * @param params.id Cat identifier
     * @param params.data Cat data to update
     * @returns Updated cat
     */
    update(params: UpdateSquadCatParams<Transaction>): Promise<SquadCat>;

    /**
     * Deletes a cat and its associated skills
     *
     * @param params.clientTx Transaction client
     * @param params.id Cat identifier
     * @returns Deleted identifier
     */
    delete(params: DeleteSquadCatParams<Transaction>): Promise<SquadCatId>;
}
