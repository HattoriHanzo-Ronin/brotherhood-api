import type { MappedUser, MappedUserIdentity, UserIdentityMapperParams, UserMapperParams, UsersMapperParams } from "../../types/users/users-mapper.js";

/**
 * Default users mapper
 *
 * @author HattoriHanzo-Ronin
 */
export default class DefaultUsersMapper {
    static userToDomain(params: UserMapperParams): MappedUser;

    static userToDomain(params: UserIdentityMapperParams): MappedUserIdentity;
    static userToDomain({ source, acl }: UserMapperParams | UserIdentityMapperParams) {
        const user = "main_account_id" in source ? DefaultUsersMapper.userInfoToDomain({ source }) : source;
        return { ...user, ...acl, roles: acl?.roles ?? [] };
    }

    static userInfoToDomain({ source }: UserMapperParams) {
        const { main_account_id, secondary_account_id, cvz_clan_data, ...user } = source;
        return {
            ...user,
            ...(cvz_clan_data ? { cvz_clan_data } : {}),
            ...(main_account_id ? { main_account_id } : {}),
            ...(secondary_account_id ? { secondary_account_id } : {})
        };
    }

    static usersToDomain({ users, aclByUser }: UsersMapperParams) {
        return users.map((user) => DefaultUsersMapper.userToDomain({ source: user, acl: aclByUser.get(user.id) }));
    }
}
