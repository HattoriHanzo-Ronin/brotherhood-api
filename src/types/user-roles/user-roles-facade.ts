import type { UserAcl, UserRolesMapperParams } from "./user-roles-mapper.js";

export type UserAclByUser = Map<string, UserAcl>;

export type UserRolesWriteParams<Transaction> = UserRolesMapperParams & { clientTx: Transaction };
