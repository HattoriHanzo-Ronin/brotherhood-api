import { SOCKET_ROLES } from "../config/constants.js";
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
    static canSubscribe({ authUser: { roles }, entities }: SocketSubscriptionPermissionParams): boolean {
        return entities.every((entity) => roles.includes(SOCKET_ROLES[entity]));
    }
}
