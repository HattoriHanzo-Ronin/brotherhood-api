import type UsersService from "../../services/users-service.js";
import type UsersMapper from "../../mappers/users-mapper.js";
import type UserRolesFacade from "../../facades/user-roles-facade.js";
import type DataVersionsFacade from "../../facades/data-versions-facade.js";
import type SocketNotificationsPublisher from "../socket-sessions/socket-notifications-publisher.js";
import type { AuthUserParams } from "../auth/auth-facade.js";
import type { Role } from "../user-roles/user-roles-model.js";
import type { UserDomainInfo } from "./users-mapper.js";
import type { UserAcl } from "../user-roles/user-roles-mapper.js";

export type UsersFacadeDependencies<Transaction> = {
    usersService: UsersService<Transaction>;
    usersMapper: UsersMapper;
    dataVersionsFacade: DataVersionsFacade<Transaction>;
    socketNotificationsPublisher: SocketNotificationsPublisher<Transaction>;
    userRolesFacade: UserRolesFacade<Transaction>;
    readSnapshot: <Result>(callback: (clientTx: Transaction) => Promise<Result>) => Promise<Result>;
    tx: <Result>(callback: (clientTx: Transaction) => Result | Promise<Result>) => Promise<Result>;
};

export type AllowedManageParams = AuthUserParams & { userRoles: Role[] };
export type FilterAclParams = Partial<AuthUserParams> & { source: UserDomainInfo & Partial<UserAcl> };
export type ForbiddenParams = { condition: unknown };
