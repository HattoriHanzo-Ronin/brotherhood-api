const USER_ROLE = Object.freeze({ admin: "ADMIN", cvz: "CVZ", forum: "FORUM" } as const);

const AUTH_COOKIE = Object.freeze({ access: "access_token", refresh: "refresh_token" } as const);

const SOCKET_ENTITY = Object.freeze({ users: "users", logs: "logs", gifts: "gifts" } as const);
const SOCKET_ROLES = Object.freeze({
    [SOCKET_ENTITY.users]: USER_ROLE.admin,
    [SOCKET_ENTITY.logs]: USER_ROLE.admin,
    [SOCKET_ENTITY.gifts]: USER_ROLE.admin
});

const SOCKET_DEFAULTS = Object.freeze({
    maxConnections: 300,
    maxConnectionsPerUser: 3,
    inactivityTimeout: 900_000,
    pingTimeout: 5_000
});

export { USER_ROLE, AUTH_COOKIE, SOCKET_ENTITY, SOCKET_ROLES, SOCKET_DEFAULTS };
