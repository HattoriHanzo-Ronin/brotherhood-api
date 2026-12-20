import type { GetAllTownCharactersParams, CreateTownCharacterParams, DeleteTownCharacterParams, GetTownCharacterParams, TownCharacter, TownCharacterId, UpdateTownCharacterParams } from "../types/town-characters/town-characters-model.js";

export default interface TownCharactersService<Transaction> {
    /**
     * Returns all town characters
     *
     * @param [params.clientTx] Transaction client for a consistent read
     * @returns Town characters ordered by name
     */
    getAll(params?: GetAllTownCharactersParams<Transaction>): Promise<TownCharacter[]>;

    /**
     * Creates a town character
     *
     * @param params.clientTx Transaction client
     * @param params.character Character data
     * @returns Created town character
     */
    create(params: CreateTownCharacterParams<Transaction>): Promise<TownCharacter>;

    /**
     * Updates a town character by identifier
     *
     * @param params.clientTx Transaction client
     * @param params.id Character identifier
     * @param params.data Character data
     * @returns Updated town character
     */
    update(params: UpdateTownCharacterParams<Transaction>): Promise<TownCharacter>;

    /**
     * Returns the identifier of an existing character
     *
     * @param params.id Character identifier
     * @param params.clientTx Transaction client
     * @param [params.lock] Locks the row against deletion
     * @returns Character identifier
     */
    getById(params: GetTownCharacterParams<Transaction>): Promise<TownCharacterId>;

    /**
     * Deletes a town character by identifier
     *
     * @param params.clientTx Transaction client
     * @param params.id Character identifier
     * @returns Deleted character identifier
     */
    delete(params: DeleteTownCharacterParams<Transaction>): Promise<TownCharacterId>;
}
