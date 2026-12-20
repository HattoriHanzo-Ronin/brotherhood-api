import type UserCharacterInteractionsService from "../user-character-interactions-service.js";
import type { UserCharacterInteractionsServiceDependencies } from "../../types/user-character-interactions/default-user-character-interactions-service.js";
import type {
    UpsertUserCharacterInteractionParams,
    UserCharacterInteractionsByCharactersParams
} from "../../types/user-character-interactions/user-character-interactions-model.js";

/**
 * Default user character interactions service
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUserCharacterInteractionsService<Transaction> implements UserCharacterInteractionsService<Transaction> {
    constructor(private readonly dependencies: UserCharacterInteractionsServiceDependencies<Transaction>) {}

    getByCharacters(params: UserCharacterInteractionsByCharactersParams<Transaction>) {
        return this.dependencies.userCharacterInteractionsModel.getByCharacters(params);
    }

    async upsert(params: UpsertUserCharacterInteractionParams<Transaction>) {
        const { userCharacterInteractionsModel, entityError } = this.dependencies;
        try {
            return await userCharacterInteractionsModel.upsert(params);
        } catch (error) {
            entityError(error);
            throw error;
        }
    }
}
