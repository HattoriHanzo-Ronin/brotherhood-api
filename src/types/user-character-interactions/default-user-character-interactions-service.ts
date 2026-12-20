import type UserCharacterInteractionsModel from "../../models/user-character-interactions-model.js";

export type UserCharacterInteractionsServiceDependencies<Transaction> = {
    userCharacterInteractionsModel: UserCharacterInteractionsModel<Transaction>;
    entityError: (error: unknown) => void;
};
