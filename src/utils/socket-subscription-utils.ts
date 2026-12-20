import { SOCKET_ENTITY, SOCKET_ROLES, USER_ROLE } from "../config/constants.js";
import type { SocketSubscriptionPermissionParams } from "../types/socket-sessions/socket-sessions-service.js";

/**
 * Checks permissions for socket subscriptions
 *
 * @author HattoriHanzo-Ronin
 */
export default class SocketSubscriptionUtils {
    /**
     * Checks each requested entity against the authenticated session
     *
     * @param params.authUser Authenticated user
     * @param params.entities Requested subscriptions
     * @returns Whether every requested entity is authorized
     */
    static canSubscribe({ authUser: { roles, scope }, entities }: SocketSubscriptionPermissionParams): boolean {
        const { admin, cvz } = USER_ROLE;
        return entities.every((entity) => {
            if (entity === SOCKET_ENTITY.gifts) {
                return roles.includes(admin) && roles.includes(cvz);
            }

            return roles.includes(SOCKET_ROLES[entity]) && (entity !== SOCKET_ENTITY.logs || scope?.includes(admin));
        });
    }
}
