import type CvzClanMembersModel from "../../models/cvz-clan-members-model.js";

export type CvzClanMembersServiceDependencies<Transaction> = { cvzClanMembersModel: CvzClanMembersModel<Transaction>; entityError: (error: unknown) => void };
