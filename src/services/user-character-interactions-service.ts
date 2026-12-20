import type {
    UpsertUserCharacterInteractionParams,
    UserCharacterInteraction,
    UserCharacterInteractionsByCharactersParams
} from "../types/user-character-interactions/user-character-interactions-model.js";

export default interface UserCharacterInteractionsService<Transaction> {
    /**
     * Returns one user's interactions with the specified characters
     *
     * @param params.userId User identifier
     * @param params.characterIds Character identifiers
     * @param params.clientTx Transaction client for a consistent read
     * @returns User interactions with the characters
     */
    getByCharacters(params: UserCharacterInteractionsByCharactersParams<Transaction>): Promise<UserCharacterInteraction[]>;

    /**
     * Saves the supplied interaction dates for a user's character
     *
     * @param params.clientTx Transaction containing the interaction update
     * @param params.userId User identifier
     * @param params.characterId Character identifier
     * @param params.data Interaction dates to update
     * @returns Stored interaction
     */
    upsert(params: UpsertUserCharacterInteractionParams<Transaction>): Promise<UserCharacterInteraction>;
}
