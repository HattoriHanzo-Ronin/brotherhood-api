import type GiftsModel from "../../models/gifts-model.js";

export type GiftsServiceDependencies<Transaction> = { giftsModel: GiftsModel<Transaction>; entityError: (error: unknown) => void };
