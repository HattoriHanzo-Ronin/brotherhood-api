import type {
    UpsertUserCharacterInteractionParams,
    UserCharacterInteraction,
    UserCharacterInteractionsByCharactersParams
} from "../types/user-character-interactions/user-character-interactions-model.js";

export default interface UserCharacterInteractionsModel<Transaction> {
    /**
     * Returns the gift and conversation dates for one user and the specified characters
     *
     * @param params.userId User identifier
     * @param params.characterIds Character identifiers
     * @param params.clientTx Transaction client for a consistent read
     * @returns Interaction dates as YYYY-MM-DD or null
     */
    getByCharacters(params: UserCharacterInteractionsByCharactersParams<Transaction>): Promise<UserCharacterInteraction[]>;

    /**
     * Inserts or updates the supplied interaction dates for a user's character
     *
     * @param params.clientTx Transaction containing the interaction update
     * @param params.userId User identifier
     * @param params.characterId Character identifier
     * @param params.data Interaction dates to update
     * @returns Stored interaction with any unchanged dates
     */
    upsert(params: UpsertUserCharacterInteractionParams<Transaction>): Promise<UserCharacterInteraction>;
}
