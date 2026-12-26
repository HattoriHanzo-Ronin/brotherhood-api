import type { CvzClanData } from "../cvz-clan-members/cvz-clan-members-model.js";
import type { UserAclByUser } from "../user-roles/user-roles-facade.js";
import type { UserAcl } from "../user-roles/user-roles-mapper.js";
import type { UserAuthentication, UserBasicInfo } from "./users-model.js";

export type UserIdentity = Pick<UserAuthentication, "id" | "username">;
export type UserMapperParams = { source: UserBasicInfo; acl?: UserAcl };
export type UserIdentityMapperParams = { source: UserIdentity; acl?: UserAcl };
export type UsersMapperParams = { users: UserBasicInfo[]; aclByUser: UserAclByUser };
export type UserDomainInfo = Omit<UserBasicInfo, "main_account_id" | "secondary_account_id" | "cvz_clan_data"> & {
    cvz_clan_data?: CvzClanData;
    main_account_id?: string;
    secondary_account_id?: string;
};
export type MappedUser = UserDomainInfo & UserAcl;
export type MappedUserIdentity = UserIdentity & UserAcl;
