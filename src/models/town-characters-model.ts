import type { GetAllTownCharactersParams, CreateTownCharacterParams, DeleteTownCharacterParams, GetTownCharacterParams, TownCharacter, TownCharacterId, UpdateTownCharacterParams } from "../types/town-characters/town-characters-model.js";

export default interface TownCharactersModel<Transaction> {
    /**
     * Returns all town characters
     *
     * @param [params.clientTx] Transaction client for a consistent read
     * @returns Town characters ordered by name
     */
    getAll(params?: GetAllTownCharactersParams<Transaction>): Promise<TownCharacter[]>;

    /**
     * Inserts a town character
     *
     * @param params.clientTx Transaction client
     * @param params.character Character data
     * @returns Created town character
     */
    insert(params: CreateTownCharacterParams<Transaction>): Promise<TownCharacter>;

    /**
     * Updates a town character by identifier
     *
     * @param params.clientTx Transaction client
     * @param params.id Character identifier
     * @param params.data Character data
     * @returns Updated town character or null when it does not exist
     */
    update(params: UpdateTownCharacterParams<Transaction>): Promise<TownCharacter | null>;

    /**
     * Returns the identifier of an existing character
     *
     * @param params.id Character identifier
     * @param params.clientTx Transaction client
     * @param [params.lock] Locks the row against deletion
     * @returns Character identifier or null when it does not exist
     */
    getById(params: GetTownCharacterParams<Transaction>): Promise<TownCharacterId | null>;

    /**
     * Deletes a town character by identifier
     *
     * @param params.clientTx Transaction client
     * @param params.id Character identifier
     * @returns Deleted character identifier or null when it does not exist
     */
    delete(params: DeleteTownCharacterParams<Transaction>): Promise<TownCharacterId | null>;
}
