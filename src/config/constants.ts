const USER_ROLE = Object.freeze({ admin: "ADMIN", cvz: "CVZ" } as const);

const AUTH_COOKIE = Object.freeze({ access: "access_token", refresh: "refresh_token" } as const);

const SOCKET_ENTITY = Object.freeze({ users: "users" } as const);

export { USER_ROLE, AUTH_COOKIE, SOCKET_ENTITY };
