# Brotherhood API

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-black?logo=express)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
![Vitest](https://img.shields.io/badge/Vitest-Testing-6E9F18?logo=vitest)
[![pnpm](https://img.shields.io/badge/pnpm-12.x-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **The backend foundation for the Brotherhood platform, built around shared services, game integrations and a layered Node.js architecture.**

Brotherhood API is being assembled incrementally. The current foundation provides the Express application, PostgreSQL connection and transaction infrastructure, explicit runtime configuration, shared validation, centralized HTTP error handling, resource version tracking, the user and role domain, cookie-based authentication, user administration endpoints, account linking, per-user CVZ clan progression, authenticated WebSocket sessions, transactional PostgreSQL notifications, private log browsing, shared WebP image storage, town characters with personal interaction dates, squad cats with skills and persistent skins, shared calendar events for characters and cats, a community forum with categories, threads and replies, a versioned shared gift catalog with character-specific friendship points, and persistent JSON logging. Further real-time integrations and the Cats VS Zombies integration are introduced through the modules listed in the roadmap.

## Why this project?

Brotherhood API brings common platform services and game-specific modules into one backend. The goal is to keep HTTP handling, business rules and infrastructure separate so new modules can reuse the same foundations.

## Features

| Area | Current implementation |
| --- | --- |
| HTTP Foundation | Express 5 application with separate application setup and server startup |
| Configuration | Validated environment variables for HTTP, PostgreSQL and logging |
| Persistence Infrastructure | Reusable pg-promise client, connection settings and SQL column helpers |
| Transactions | Normal transactions and read-only repeatable-read snapshots prepared in the composition root |
| Authentication | HttpOnly access and refresh cookies, transactional refresh rotation and logout |
| Users and Roles | HTTP administration and self-service endpoints with ADMIN/CVZ/FORUM roles, scopes and transactional role writes |
| Account Linking | Optional primary-account UUIDs and reverse secondary-account identifiers |
| CVZ Clan Members | ADMIN and CVZ writes, optional progression on users and transactional users-version notifications |
| Transactional Notifications | PostgreSQL LISTEN/NOTIFY distributes committed user and shared gift versions to API replicas |
| WebSocket Sessions | Owned sessions, authorized subscriptions, connection limits and heartbeat |
| Resource Versions | Transaction-bound version reads and change detection for users and shared gifts |
| Secrets | Database password and separate JWT signing secrets loaded from files and cached in memory |
| Validation | Shared Zod schemas, UUID validation and reusable validation utilities |
| Error Handling | Centralized HTTP error responses with diagnostic causes retained internally |
| Logging | Persistent JSON records organized by UTC month and date |
| Town Characters | CVZ listing, transactional character/gift relations and public WebP reads |
| Character Interactions | Per-user gift/talk dates, self-service updates and schema validation against the current UTC day |
| Squad Cats | CVZ listing, transactional skills and named skins with independent WebP images |
| Forum | Ordered groups and categories, transactional threads and posts, title search and moderation requiring both ADMIN and FORUM |
| CVZ Events | Shared date-only events managed with ADMIN and CVZ, with nullable associations and nested metadata on characters and cats |
| Shared Gifts | Catalog CRUD with ADMIN and CVZ, independent friendship points per character and transactional version notifications |
| Image Storage | Shared file-storage contract, atomic replacement and WebP container validation |
| Log Browsing | Private date listings, filtered pages, conditional ETags and local WebSocket change notices |
| Diagnostics | Error serialization, cause chains and sensitive-data redaction |
| Retention | Startup cleanup and scheduled weekly cleanup in UTC |
| Testing | Vitest coverage for configuration, SQL helpers, resource versions, HTTP validation and file logging |

## Architecture

The project follows the layered architecture established in `api-node-express`. Domain modules are introduced incrementally around this request flow:

```mermaid
flowchart TD
    Route[Route] --> Controller[Controller]
    Controller --> Facade[Facade]
    Facade --> Service[Service]
    Facade --> Mapper[Mapper]
    Service --> Model[Model]
    Model --> DB[(PostgreSQL)]
```

| Layer | Responsibility |
| --- | --- |
| Controller | HTTP input and output |
| Facade | Use-case orchestration, access rules and transaction boundaries |
| Mapper | Transformation from persisted data to domain responses |
| Service | Business rules |
| Model | SQL and persistence |

`src/app.ts` configures Express and the shared HTTP middleware. `src/server-postgres.ts` composes the PostgreSQL client, transaction helpers and HTTP server, replacing the initial `src/server.ts` entry point. Infrastructure components are grouped by responsibility under `src/utils`, with their contracts and configuration types under `src/types`.

Project conventions are defined in [ai-context.md](ai-context.md).

## Getting Started

### Requirements

- Node.js 24 or later
- An existing PostgreSQL database
- pnpm 12.8.1, as declared in `package.json`

### Installation

```bash
pnpm install --frozen-lockfile
```

### Configuration

Copy the configuration example and adjust its values:

```bash
cp .env.example .env
```

The start script loads `.env` when present. Except for `NODE_ENV` and the optional socket settings, all variables below are required; missing or invalid values prevent startup. The values in `.env.example` are examples rather than application defaults.

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port, from 1 to 65535 |
| `NODE_ENV` | Set to `production` to require HTTPS in `APP_ORIGIN` |
| `APP_ORIGIN` | Trusted browser origin, including scheme and optional port, without a path |
| `JWT_SECRET_FILE` | File containing the access-token signing secret, at least 32 bytes |
| `REFRESH_JWT_SECRET_FILE` | File containing the refresh-token signing secret, at least 32 bytes |
| `JWT_ACCESS_TOKEN_EXPIRES_IN` | Access JWT and cookie lifetime with a unit, such as `15min` |
| `JWT_REFRESH_TOKEN_EXPIRES_IN` | Refresh JWT and cookie lifetime with a unit, such as `7d` |
| `SOCKET_MAX_CONNECTIONS` | Optional total session limit per process; default `300` |
| `SOCKET_MAX_CONNECTIONS_PER_USER` | Optional session limit per user; default `3` |
| `SOCKET_SESSION_INACTIVITY_TIMEOUT` | Optional inactivity timeout in milliseconds; default `900000` |
| `SOCKET_PING_TIMEOUT` | Optional pong wait in milliseconds, from 1 to 30000; default `5000` |
| `SOCKET_RESERVED_CONNECTIONS` | Optional comma-separated `user-id:count` reservations; empty by default |
| `HOSTDB` | PostgreSQL host |
| `PORTDB` | PostgreSQL port, from 1 to 65535 |
| `USERDB` | PostgreSQL user |
| `DB` | Existing database name |
| `PASSDB_FILE` | Path to the file containing the database password |
| `IMG_DIR` | Required root directory for entity image storage |
| `IMAGE_CONVERTER_URL` | Internal HTTP or HTTPS origin for JPEG and PNG conversion. Defaults to `http://127.0.0.1:8001` |
| `LOG_LEVEL` | Minimum level to write: `debug`, `info`, `warn` or `error` |
| `LOG_DIRECTORY` | Directory used to store log files |
| `LOG_RETENTION_WEEKS` | Number of completed UTC calendar weeks to retain, at least 1 |
| `LOG_CLEANUP_WEEKDAY` | UTC cleanup weekday, from 0 for Sunday to 6 for Saturday |
| `LOG_CLEANUP_HOUR` | UTC cleanup hour, from 0 to 23 |

The process must be able to read `PASSDB_FILE` and create and write files under `LOG_DIRECTORY`. Provide a non-empty password file, for example through a mounted secret, and set its path in `.env`. The password itself is read from the file rather than supplied as an environment value. Use separate randomly generated signing secrets, for example generated with `openssl rand -hex 32`, and mount their files at the configured paths. The example database name and file paths should be adjusted to your deployment.

### Building and Running

```bash
pnpm build
pnpm start
```

TypeScript compiles to `dist/`. Rebuild after changing source files before starting the API again.

### Testing

Install the converter dependencies before running the image conversion integration tests.

```bash
pnpm --dir image-converter install --frozen-lockfile
pnpm test
pnpm typecheck
pnpm lint
```

Tests currently cover environment validation, required database secret configuration, SQL column formatting, shared UUID validation, HTTP error responses, JSON parsing and payload errors, log output, retention, scheduled cleanup, diagnostic sanitization, version precision, changed-resource filtering, user access rules, user validation, role mappings, token claims, refresh rotation, authentication cookies, user administration endpoints, account linking, the WebSocket session lifecycle, PostgreSQL notification delivery, private log browsing, shared image storage, town-character endpoints, user interaction isolation, UTC date validation, versioned gift listings and notifications, squad-cat skill replacement, skin persistence, role combinations, image cleanup, forum moderation, title search, shared JPEG/PNG conversion, WebP passthrough, scoped role assignment, clan membership writes, large-counter precision and optional clan-data mapping. The tests run without a live PostgreSQL server.

## PostgreSQL Infrastructure

`PostgresClient` configures the shared pg-promise client from the validated environment and the password loaded through `SECRETS.passDb`. Connections are opened on demand when queries execute. The composition root prepares these transaction entry points for the domain modules:

| Helper | Behavior |
| --- | --- |
| `tx` | Runs a callback inside a PostgreSQL transaction |
| `readSnapshot` | Runs a callback inside a read-only transaction with repeatable-read isolation |

`PostgresDbUtils` creates table-aware `ColumnSet` definitions, qualifies SQL column names with aliases and provides the null/undefined predicate used to omit unset update values. These helpers retain property mappings and PostgreSQL casts when generating SQL.

Database models are added with their owning modules; the data-version model is available for shared version reads. Configure the external database separately; this infrastructure does not create its schema or tables.

## Resource Version Tracking

The data-version model, service and facade read from the existing `data_versions` table. The database must provide resource identifiers and non-null versions, including rows with `id = 'users'` and `id = 'gifts'`. Initial rows and version increments are managed by the database schema and its update rules.

| Operation | Result |
| --- | --- |
| `getById({ id, clientTx })` | `{ version }` read through the supplied transaction |
| `getChanged({ clientTx })` | A map containing the supported versions changed in that transaction, such as `{ users: "42", gifts: "8" }` |

Versions are selected as PostgreSQL text and remain strings through the service and facade, preserving BIGINT values beyond JavaScript's safe integer range. The facade exposes `users` and `gifts` in change maps; rows for other resources are ignored. If no supported resource changed, the map is empty.

PostgreSQL change detection compares each version row's `xmin` with the transaction ID returned by `pg_current_xact_id_if_assigned()`. Callers supply the transaction client so version reads can share the same transaction or read snapshot as their associated data.

`server-postgres.ts` constructs the model, service and facade. The users listing returns its snapshot version in the `Data-Version` header. The gift listing returns `{ version, data }` in JSON. User and gift writes queue their changed versions in the same PostgreSQL transaction; listeners deliver them after commit.

## Authentication

| Method and route | Behavior |
| --- | --- |
| `POST /auth` | Validates `{ "username": "…", "password": "…" }`, returns `{ user }` and sets both session cookies |
| `POST /auth/refresh` | Reads the refresh cookie, rotates the stored refresh token and returns `{ user }` with replacement cookies |
| `DELETE /auth` | Requires a valid access cookie, revokes the refresh cookie's session, clears both cookies and returns `204` |

Tokens are delivered through cookies rather than JSON. Both cookies use `HttpOnly` and `SameSite=Strict`; `Secure` is enabled when `APP_ORIGIN` uses HTTPS. The access cookie uses path `/`, and the refresh cookie uses `/auth`. Cookie lifetimes match the JWT durations, and successful session responses use `Cache-Control: no-store`.

`APP_ORIGIN` identifies the trusted browser origin for mutations. Requests with an `Origin` header must match it exactly; a supplied `Sec-Fetch-Site` must be `same-origin`. Requests without either header are accepted. This check does not configure cross-origin browser access or add CORS headers. Serve the web application and API through the same browser origin for this contract; private server-to-server addresses can differ. Development accepts HTTP origins; `NODE_ENV=production` requires HTTPS.

Access and refresh JWTs use separate signing secrets. Access claims contain the user identifier, roles and scope; refresh claims contain the identifier and a unique session token identifier. Refresh creates its replacement and deletes the previous stored token in one transaction. If the previous token has already been consumed, renewal fails. Logout revokes the refresh token; previously issued access JWTs retain their claims until expiration.

The external database must also provide `refresh_tokens`, `pgcrypto` and the database-side logic that hashes `users.password` on insertion and updates and `refresh_tokens.token` on insertion. Refresh lookup uses the SHA-256 digest of the supplied token. The `refresh_tokens_user_active` check prevents token issuance for inactive users. The API does not create these schema objects.

## Users and Roles

The user and role modules provide models, services, mappers and facades composed in `server-postgres.ts`. Authentication and the `/users` HTTP routes use these components. The controller handles validation and HTTP responses, while the facade retains scope checks and transaction boundaries.

| Method and route | Access and response |
| --- | --- |
| `GET /users` | `ADMIN` role; returns the accessible users as an array and the snapshot version in `Data-Version` |
| `GET /users/:id` | `ADMIN` role; returns an accessible user or `404` |
| `POST /users` | `ADMIN` role; receives username, password, active and permitted roles/scope; returns the created user with `201` |
| `PATCH /users` and `PUT /users` | Authenticated; receives an `id` and fields to update; the facade applies administrative and self-service rules |
| `PATCH /users/password` and `PUT /users/password` | Authenticated; receives currentPassword and newPassword; returns `200` with no body |
| `DELETE /users/:id` | `ADMIN` role; deletes an accessible user and returns `{ id }` |

All routes require an access cookie. Mutations also apply the configured origin check, and JSON bodies are limited to 16 KiB. UUIDs and bodies are validated with the existing schemas. `PUT` and `PATCH` share the same update handlers and partial-update contract. Unknown routes return `404` before authentication is applied; invalid UUIDs on matching routes are validated after access checks.

Usernames preserve their case and accept 3–30 letters, digits, hyphens or underscores. Passwords require 8–128 characters and must satisfy the shared password format. Validation normalizes role and scope values to `ADMIN`, `CVZ` or `FORUM`.

| Access rule | Behavior |
| --- | --- |
| `ADMIN` scope | Allows management of all users and assignment of roles and scopes |
| `CVZ` or `FORUM` scope | Allows management of users whose roles all fall within the scope and assignment of roles from that scope |
| ACL visibility | Roles and scopes are returned to administrators with `ADMIN` scope; limited administrators receive only assigned roles within their own scope |
| Self-service | Updates to other accounts, roles, scopes and active status require administrative permissions; password changes verify the current password |

An administrator with `ADMIN` scope must supply roles when creating an account. Scopes belong to accounts with the `ADMIN` role. User creation and role writes share a transaction; replacing roles deletes and reinserts assignments through the supplied transaction. Listing reads the version, users and roles in one read-only snapshot, then filters results according to the caller's scope.

A limited administrator can send an explicit, nonempty `roles` list when creating a user or editing another account they can manage. Each requested role must belong to their session scope. An explicit list replaces the account's assigned roles. Omitting `roles` on creation assigns the full scope, and omitting it on update preserves the existing roles. Changes to `scope` require an administrator with ADMIN scope. Limited administrators cannot change their own roles or manage accounts with roles outside their scope. Role updates read and lock the target user in the same transaction as the role replacement. Login and refresh reconstruct scopes from the configured role catalog, including FORUM.

The external database must provide `users`, `user_roles` and the `user_role_enum` PostgreSQL type with `ADMIN`, `CVZ` and `FORUM` values, along with the `users` row in `data_versions`. Database-side password storage and updates remain the responsibility of the existing schema; password checks use PostgreSQL `crypt`. Username uniqueness violations map to `409 USER_USERNAME_ALREADY_EXISTS`. No database schema is created by the API.

## CVZ Clan Members

Clan progression is stored independently in `cvz_clan_members` and exposed as the optional `cvz_clan_data` object on user reads. The users model includes the object in the same SQL query. The users mapper omits it when the membership is absent and preserves nullable fields inside an existing object.

Creating and editing memberships require both `ADMIN` and `CVZ`, an access cookie and the configured origin check.

| Method and route | Contract |
| --- | --- |
| `POST /cvz-clan-members` | Receives `user_id` and optional progression fields. Returns `201` with the persisted membership. |
| `PUT/PATCH /cvz-clan-members/:id` | The path identifies the user. Partially updates an existing membership and returns the persisted record. |

Writable fields are `experience_contributed`, `is_officer`, `max_wave` and `max_power`. Creation defaults counters to zero and `is_officer` to false. Updates preserve omitted fields and require at least one writable field. Counters must be nonnegative integers. `max_wave` uses the PostgreSQL INTEGER range. BIGINT counters accept safe JSON integers or decimal strings up to `9223372036854775807` and are returned as decimal strings to preserve precision.

The database manages `last_updated` and `last_officer_date`. Both are returned as UTC calendar dates, with `last_officer_date` nullable. Every update sets `last_updated` to the current UTC day. Changing `is_officer` from true to false sets `last_officer_date` to that day; other updates preserve it. Requests cannot set either date. The user object contains `{ last_updated, experience_contributed, is_officer, last_officer_date, max_wave, max_power }` under `cvz_clan_data`; mutation responses also include `user_id`.

Duplicate membership returns `409 CVZ_CLAN_MEMBER_ALREADY_EXISTS`. A missing user on creation returns `404 USER_NOT_FOUND`. Updating a missing membership returns `404 CVZ_CLAN_MEMBER_NOT_FOUND`.

The database must provide the `cvz_clan_members` table and its date and version triggers. The triggers must target `cvz_clan_members` and increment the existing `users` resource version. Writes publish changed versions in the same transaction through the existing PostgreSQL notification publisher, allowing users subscribers to refresh the listing.

## WebSocket Sessions

| Method and route | Behavior |
| --- | --- |
| `POST /socket-sessions` | Creates an owned pending session and returns `201` with `{ id, expiresAt }` |
| `POST /socket-sessions/:id/refresh` | Refreshes an owned subscribed session using the current access cookie and returns `{ id, expiresAt }` |
| `DELETE /socket-sessions/:id` | Closes an owned session and returns `204` |

These routes require the access cookie and the configured origin check. An authenticated user can create a session, but subscription permissions are checked separately: `users` requires the `ADMIN` role, `logs` requires the `ADMIN` role and `ADMIN` scope, and `gifts` requires both `ADMIN` and `CVZ` roles.

Connect to `/events/<session-id>` using `ws` or `wss` according to the deployment. The WebSocket handshake requires the access cookie and an `Origin` matching `APP_ORIGIN`. Send one text message such as `{ "entities": ["users"] }`; the server acknowledges with `{ "subscribed": ["users"] }`. Invalid subscriptions produce an error message and close the connection. The maximum WebSocket payload is 4096 bytes. Entity-version notifications have the shape `{ "entity": "users", "version": "42" }`.

Pending sessions must subscribe within 30 seconds. Once subscribed, expiry is the earlier of the access token expiration and the inactivity timeout. Successful notification delivery and HTTP session refresh update that deadline. Refreshing a pending session does not extend its subscription window. Renew the access cookie through `/auth/refresh` and then refresh the socket session to extend its access deadline and recheck subscription permissions.

A session belongs to its creator and accepts one connection. Pending sessions count against capacity; slots are released after removal and, for connected sessions, after the socket closes. Reservations preserve capacity for configured user identifiers, within the per-user and global limits. Sessions are held in memory per API process; session creation, refresh and WebSocket upgrade must reach the same process.

The gateway sends a ping every 30 seconds and terminates connections that do not answer within `SOCKET_PING_TIMEOUT`. Disconnects and expiry remove the session. Unexpected gateway and delivery failures produce diagnostic logs without routine connection monitoring.

User and gift creation, updates and deletion publish changed resource versions transactionally. Each PostgreSQL listener forwards committed events to its local WebSocket subscribers.

## PostgreSQL Notifications

User creation, updates (including roles and password changes), gift catalog writes and successful deletion read the changed `data_versions` rows through the write transaction and execute `pg_notify` on that same client. PostgreSQL delivers notifications after commit; rolled-back writes do not generate committed notifications. Empty version maps are skipped.

Each process opens a dedicated PostgreSQL connection and listens on `brotherhood_api_socket_events_v1`. API replicas must use the same database and access JWT secret. The publisher encrypts and authenticates event payloads with AES-256-GCM using a key derived from that secret and the channel name. Listeners validate decoded events before forwarding user and gift versions to local subscribers. No new environment variable or table is introduced.

If the listener loses its connection, it retries every five seconds. After each successful LISTEN, including startup, the process closes its existing socket sessions so clients reconnect, subscribe again and reload their lists. Notifications are transient; they are not a durable queue or a replacement for reading the current list and its version: the `Data-Version` header for users, or the JSON `version` field for gifts.

WebSocket sessions and limits remain local to each process. Route `/socket-sessions`, its subroutes and `/events/:id` to the same replica using affinity, including the upgrade request. Other HTTP operations may use any replica: committed database notifications reach all active listeners. A replica failover requires a new socket session and a list reload.

Changes made directly in PostgreSQL may increment versions through schema triggers, but this publisher only emits notifications for writes processed by the API. External writers must arrange their own notification integration if required. The database must already provide the version rows and increment triggers described above; the API does not create its schema.

## Account Linking

Create a secondary account through `POST /users` with `main_account_id` set to the existing principal user's UUID, or change that relationship through `PATCH /users` or `PUT /users` with the secondary account's `id` and `main_account_id`.

| Input or response field | Meaning |
| --- | --- |
| `main_account_id: "<uuid>"` | Links the account to an existing principal account accessible to the administrator |
| `main_account_id: null` | Removes the link during an update |
| Omitted `main_account_id` | Leaves the link unchanged during an update |
| Response `main_account_id` | Identifies the principal account from its secondary account |
| Response `secondary_account_id` | Identifies the secondary account from its principal account; read-only |

Responses omit either relationship field when its database value is null. Listing, individual reads, creation and updates use the same mapping. Existing role and scope protections apply: ordinary users cannot change these links, and administrators must have access to the selected principal account. Update validation rejects linking an account to itself, including UUIDs with different letter case.

The external `users` table must provide a nullable UUID `main_account_id`, with foreign key `users_main_account_id_fkey` referencing `users(id)` using `ON DELETE SET NULL`, and unique constraint `users_main_account_id_key`. The uniqueness constraint allows at most one secondary account per principal. `secondary_account_id` is derived when reading and is not a stored column. Self-link validation belongs to the API schema; no additional database CHECK constraint is required by this contract.

A missing or inaccessible principal returns `404 USER_NOT_FOUND` during the access lookup. A foreign-key failure maps to `404 USER_MAIN_ACCOUNT_NOT_FOUND`; a duplicate principal assignment maps to `409 USER_ACCOUNT_LINK_CONFLICT`. Database schema changes must be applied externally.

## Validation and Error Handling

`ZodUtils` provides shared validation messages, schema composition, case-insensitive enum normalization and custom refinement helpers. Validation failures produce an `ApiError` with HTTP `400`, the `VALIDATION_FAILED` code and optional field details. A shared UUID schema is available under `src/schemas/common/id-schema.ts`.

`ApiError` carries the response status, code, client-facing message and optional details. Its underlying cause remains available for diagnostics. Error responses use the existing JSON shape:

```json
{
    "code": "VALIDATION_FAILED",
    "message": "Error al validar los datos",
    "details": [{ "field": "id", "message": "UUID no válido" }]
}
```

The shared middleware preserves explicit API errors, translates malformed JSON into `400` and payload-limit errors into `413`, and returns `404 ROUTE_NOT_FOUND` for unknown paths. Unexpected failures return `500 INTERNAL_ERROR` with a generic message, while the original error is recorded once for diagnosis. HTTP error records retain the request path in `httpPath` without its query string.

Domain routes will apply their schemas and body parsers as they are introduced. The user module maps PostgreSQL uniqueness failures to the user conflict error; other domain mappings are introduced with their owning modules.

## Logging

Logs are appended to daily UTC files:

```text
<LOG_DIRECTORY>/YYYY-MM/YYYY-MM-DD.log
```

Each record includes a timestamp, level, service, source, event and message. Optional context and error fields preserve diagnostic information, including error causes. Credentials and other sensitive values are redacted before writing.

Context fields can be separated by newline characters within the JSON value. Each complete record occupies one line in the file.

Cleanup runs when the logger is initialized and then weekly at the configured UTC weekday and hour. Files older than the retention cutoff are removed; unrelated files are preserved.

## Private Log Browsing

`GET /logs` requires both the `ADMIN` role and `ADMIN` scope. Authentication and the role check apply on the route; the facade checks scope. Other methods on `/logs`, including `HEAD`, return `405` with `Allow: GET` after the same access checks. Unknown subroutes return `404`.

| Request | Result |
| --- | --- |
| `GET /logs` | Available UTC dates, newest first, as a JSON array |
| `GET /logs?date=2026-12-11` | First page: `{ records, nextPage, totalPages }` |
| `GET /logs?date=2026-12-11&page=2&level=error` | Page 2 filtered by level |

The optional `service` query accepts only `main-api`. Date uses `YYYY-MM-DD`; page starts at 1. Supported levels are `debug`, `info`, `warn` and `error`. Page and level require a date. Pages contain at most 10 records, ordered by descending timestamp with later file lines first for equal timestamps. `nextPage` is null when no further page exists.

Responses include `Data-Version`, representing the available log files and their metadata. Log pages also include a quoted `ETag` specific to the file, page and level. Repeating the same page with its ETag in `If-None-Match` returns `304` without a body when unchanged. The endpoint sends `Cache-Control: no-store` and `Cross-Origin-Resource-Policy: same-origin`.

Files are read from `LOG_DIRECTORY` using the existing monthly layout. Missing directories produce an empty date list; unavailable requested files produce `404 LOGS_NOT_FOUND`. Invalid queries produce `400 VALIDATION_FAILED`. Malformed records and unexpected read failures produce `500 LOGS_READ_FAILED` with diagnostic causes retained internally. The reader does not follow symbolic links to requested log files.

To observe changes, subscribe to `{ "entities": ["logs"] }` through the existing WebSocket session. This subscription also requires role and scope `ADMIN`. After the first authorized log read, the facade checks local file metadata every five seconds and emits `{ "entity": "logs", "service": "main-api", "version": "..." }` when it changes. The event signals that the client should refresh its listing or page; it does not contain log records. Repeated watcher failures are logged once until a successful check resets the failure state.

Log browsing and its watcher are local to the API process and its configured filesystem. These log events do not pass through the PostgreSQL notification channel. Deployments with separate log directories need to account for which replica serves the request and subscription.

## Shared Image Storage

`IMG_DIR` configures the image root directory. Town characters, squad cats and squad cat skins reuse this storage through the same image service, with a separate directory for each entity.

`ImageStorage` defines get, save and delete operations. `FileImageStorage` receives an entity-specific directory and maximum readable file size. On the first save it creates missing directories recursively, writes a temporary file beside the destination and renames it to replace the previous image. Files use the canonical entity identifier as their name without an extension. Each entity receives its own subdirectory, so identical identifiers remain independent.

Reads return null for missing files and symbolic links, and reject non-regular or oversized stored files. Writes remove their temporary file on failure; if cleanup also fails, both errors are preserved. Deleting a missing image is allowed. The process needs permission to create, read, write and remove files in the configured image directory.

`CharacterImagesSchema` accepts raw `image/jpeg`, `image/png` and `image/webp` uploads up to 5 MiB. It checks that bytes match the declared format and validates supported WebP container signatures and chunk boundaries. Forum attachments reuse the same upload schema.

`DefaultCharacterImagesService` converts JPEG and PNG through the shared `ImageConversionService` before atomic storage. The forum uses the same HTTP conversion implementation. Both connect to the standalone `image-converter` through `IMAGE_CONVERTER_URL`. Converted images use WebP quality 90 and fit within 1600 × 1600 pixels while preserving aspect ratio. Valid WebP uploads are stored byte for byte.

Town-character, squad-cat and skin image writes retain their PUT/PATCH routes, ADMIN and CVZ requirements and 204 responses. Unsupported media types return `415 UNSUPPORTED_CHARACTER_IMAGE_TYPE`, mismatched bytes return `400 VALIDATION_FAILED`, and decoding failures return `422 CHARACTER_IMAGE_INVALID`. Excess input or converted output returns `413 PAYLOAD_TOO_LARGE`. Conversion failures preserve the previous image. Reads return the stored WebP image.

`DefaultCharacterImagesService` delegates storage operations and checks the format when reading. A missing image produces the entity-specific `404` supplied through its dependencies; an invalid stored image raises an unexpected error for diagnosis. The storage component handles bytes independently of entity existence and access permissions, which remain the responsibility of the consuming entity's endpoints and facade.

The town-character endpoints use this storage through the shared image service. The root path is validated as configuration; its filesystem directories are created when storage first saves an image.

## Shared Gifts

The shared catalog is managed through its own controller, facade, service and model. All catalog routes require an access cookie and **both `ADMIN` and `CVZ` roles**. Having only one role, or an administrative scope without both roles, is insufficient. Mutations also check the configured origin and accept JSON bodies up to 16 KiB.

| Method and route | Contract |
| --- | --- |
| `GET /gifts` | Returns `{ version, data }`, with the shared catalog ordered by name and its version read from the same transaction snapshot |
| `POST /gifts` | Receives `{ name, gems?, gold? }`; returns the created gift with `201` |
| `PATCH /gifts/:id` and `PUT /gifts/:id` | Partial update of name, gems or gold; returns the updated gift |
| `DELETE /gifts/:id` | Deletes the shared gift and its character associations; returns `{ id }` |

A gift contains `id`, unique `name`, nullable `gems` and nullable `gold`. Creation defaults omitted costs to null. Updates preserve omitted fields and accept explicit null to clear a cost; empty updates are rejected. Friendship points do not belong to this endpoint. Changes to a shared gift are visible through every associated character without changing their individual points.

Duplicate names return `409 GIFT_NAME_ALREADY_EXISTS`; unknown gifts return `404 GIFT_NOT_FOUND`. Deletion does not delete any characters. The database must provide the cascading gift foreign key described below.

Catalog changes emit `{ "entity": "gifts", "version": "42" }` through the existing WebSocket connection. Subscribe to `gifts` in the initial subscription message; it requires both ADMIN and CVZ, just like catalog HTTP access. A notice means clients should reload `GET /gifts`, and refresh any displayed shared gift fields in characters over HTTP. The database must provide a `gifts` row in `data_versions` and a statement trigger on `gifts` that increments it after INSERT, UPDATE or DELETE, using the same mechanism as users. Character associations do not increment the shared catalog version. Publishing uses the existing PostgreSQL notification channel and write transaction, so failed catalog writes do not publish committed notices.

Keep the gift list and its version together in the client cache. Versions remain strings; compare them without converting to JavaScript numbers. If a gift socket version differs from the cached one, reload the catalog and any displayed shared gift fields in characters. Include `gifts` in the connection's initial subscription message and reload after subscription confirmation or reconnection to cover missed events. Mutations still return a gift or deleted identifier rather than a version, so invalidate the catalog after HTTP success even if no socket notice arrives.

Adding a relation with `POST /town-characters/:id/gifts` does not replace the character's selection or overwrite existing points. A duplicate pair returns `409 CHARACTER_GIFT_ALREADY_EXISTS`; clients can refresh the character list and show that the gift is already associated. Concurrent insertions are guarded by the composite key and an atomic insert. Existing PUT/PATCH collection updates retain replacement/upsert semantics. Duplicate character names retain `409 TOWN_CHARACTER_NAME_ALREADY_EXISTS`. Character and relation writes do not emit catalog notices.

## Town Characters and Gift Relations

| Method and route | Access and response |
| --- | --- |
| `GET /town-characters` | Access cookie and `CVZ` role; returns characters with nested gifts and the current user's interaction dates |
| `POST /town-characters` | Both `ADMIN` and `CVZ`; receives `{ name, gifts, event_id? }` and returns `201` |
| `PATCH /town-characters/:id` and `PUT /town-characters/:id` | Both roles; partial name, gift-list or event association update |
| `POST /town-characters/:id/gifts` | Both roles; adds one existing gift with `{ gift_id, friendship_points }`; returns `201` or `409 CHARACTER_GIFT_ALREADY_EXISTS` |
| `PATCH /town-characters/:id/gifts/:giftId` and `PUT /town-characters/:id/gifts/:giftId` | Both roles; receives `{ friendship_points }` and corrects that existing relation only |
| `DELETE /town-characters/:id` | Both roles; deletes the character and returns `{ id }` |
| `GET /town-characters/:id/image` | Public; returns the existing character's WebP image |
| `PATCH /town-characters/:id/image` and `PUT /town-characters/:id/image` | Both roles; raw `image/jpeg`, `image/png` or `image/webp` up to 5 MiB; returns `204` |

All character and image writes require **both roles at once**, an access cookie and the origin check. Character JSON bodies are limited to 16 KiB. Town-character listing still requires only CVZ, while image reading remains public.

Creation requires the gift array, which may be empty. Each entry is `{ gift_id, friendship_points }`, referencing an existing gift UUID and supplying integer points for that character. Duplicate gift IDs are rejected, including UUIDs that differ only by letter case. Names and costs must be created or changed through `/gifts`; character requests cannot create or edit shared gift definitions.

Character and relation writes share one transaction. Omitting gifts during update preserves the current list; supplying it replaces that character's associations, and an empty array clears them. The specific relation endpoint updates only its points, preserving the other relations and the shared name and costs. It returns the nested gift representation and reports `404 CHARACTER_GIFT_NOT_FOUND` if that gift is not associated with the character. Unknown characters have their existing distinct 404 error. Unknown gift references in a submitted list return `404 GIFT_NOT_FOUND`.

Responses still include `{ id, name, friendship_points, gems, gold }` for each nested gift. The gift id is shared across characters; points belong to the relation, so one gift may grant 30 points to one character and 60 to another. Listing reads characters, relations and shared gifts in one snapshot, without Data-Version or character WebSocket notifications.

Images use `<IMG_DIR>/character-images/<canonical-id>` without an extension. UUIDs and character existence are checked; upload locks the existing row before writing. Reading returns no-store and nosniff. Deleting a character commits the database deletion before removing its image; cleanup failures are logged without undoing that deletion.

The external database provides `town_characters` with a unique name, `gifts` with its unique name and costs, and `character_gifts` with only `character_id`, `gift_id` and `friendship_points`. The relation has composite primary key `(character_id, gift_id)` and cascading foreign keys to both parent tables. Deleting or clearing a character's associations retains shared gifts; deleting a gift removes its associations. The API does not create these tables.

## User Character Interactions

The character listing includes `interaction` for the authenticated CVZ user. It is `{ last_gift_date, last_talk_date }` when an interaction record exists, with each date formatted as YYYY-MM-DD or null; otherwise it is null. Another user's dates are never selected. Neither query parameters nor request bodies choose the interaction owner.

| Method and route | Contract |
| --- | --- |
| `PUT /town-characters/:id/interactions` | Access cookie, CVZ role and origin check; partial update of the current user's dates |
| `PATCH /town-characters/:id/interactions` | Same handler and partial-update contract as PUT |

Send `{ "last_gift_date": "2026-12-20" }`, `{ "last_talk_date": "2026-12-20" }`, or both. The dates must equal the current UTC day when the request is validated. The strict Zod schema rejects an empty body, other fields such as user_id, null, timestamps, invalid dates and past or future dates. Date validation belongs to the schema rather than the service.

Both routes return `{ character_id, last_gift_date, last_talk_date }`. The update inserts the user's first record or updates the existing pair; omitted dates are preserved, and omitted dates on a first insert are null. The owner always comes from the authenticated identity. ADMIN without CVZ cannot use these routes; character, image and catalog management continue to require both ADMIN and CVZ.

The facade reads interactions together with characters, shared gifts and relations through the same repeatable-read snapshot. Interaction writes use their own model and service through the character facade's transaction. Foreign-key failures translate to `404 TOWN_CHARACTER_NOT_FOUND` for an unknown character and `401 AUTHENTICATION_REQUIRED` for a user no longer present in the database.

The external `user_character_interactions` table must provide user_id, character_id, last_gift_date and last_talk_date, a composite primary key `(user_id, character_id)` and cascading foreign keys to users and town_characters. The API does not create its schema. Interaction writes do not publish WebSocket notices or change gift versions; refresh the character list over HTTP or apply the returned dates to that character after a successful update.

## Squad Cats

`GET /squad-cats` requires CVZ and returns cats with their skills and skins. POST, PUT/PATCH and DELETE require both ADMIN and CVZ roles. The module uses squad-cats routes and names throughout, including squad_cats, squad_cat_skills and squad_cat_rarity in PostgreSQL.

| Method and route | Contract |
| --- | --- |
| GET /squad-cats | CVZ; returns an array with each cat's skills and skins |
| POST /squad-cats | Both ADMIN and CVZ; receives cat data and skills, returning 201 |
| PUT/PATCH /squad-cats/:id | Both roles; partial cat update and optional full skill replacement |
| DELETE /squad-cats/:id | Both roles; deletes the cat and its skills and skins, returning `{ id }` |

Creation receives name, rarity, attack, attack_speed, critical_chance, attack_range and skills, plus optional event_id. Rarities are COMMON, RARE, EPIC, LEGENDARY and MYTHIC. Each skill requires name and cooldown and accepts the optional effects defined in squad_cat_skills. Omitted effects are stored as null, null effects are omitted from responses and zero values are retained. Decimal fields are JSON numbers with up to two decimal places and the PostgreSQL column limits.

Omitting skills during an update preserves them. Supplying the array replaces the collection, and [] removes all skills. A skill retaining its name keeps its UUID. The facade saves cats and skills transactionally. The external database must provide squad_cats, squad_cat_skills and the squad_cat_rarity type.

GET /squad-cats/:id/image is public. PUT/PATCH on that path require both ADMIN and CVZ, accept raw image/jpeg, image/png or image/webp up to 5 MiB and return 204. The API checks that the cat exists and stores its image under IMG_DIR/squad-cat-images/<id>. Deletion removes the image. Both character entities share ImageStorage. Startup creates character-images, squad-cat-images and squad-cat-skin-images below IMG_DIR if necessary.

## CVZ Events

Calendar events are shared by town characters and squad cats. All event endpoints require the access cookie and **both ADMIN and CVZ roles**. Mutations also validate the configured origin and accept JSON up to 16 KiB.

| Method and route | Contract |
| --- | --- |
| GET /cvz-events | Returns a direct array ordered by start_date, name and id |
| POST /cvz-events | Receives `{ name, start_date, end_date }`; returns the complete event with 201 |
| PUT/PATCH /cvz-events/:id | Partial update of name or dates; returns the complete event |

An event contains `{ id, name, start_date, end_date }`. Names are trimmed, nonempty and limited to 100 characters; duplicate names and identical date ranges are allowed. Dates are real calendar dates formatted as YYYY-MM-DD, with inclusive boundaries. The end must be equal to or later than the start. Partial edits lock the stored event row and validate the merged interval inside the write transaction. Empty edits and invalid dates return `400 VALIDATION_FAILED` with field details; missing events return `404 EVENT_NOT_FOUND`. There is no event deletion endpoint.

Character and cat creation/update accept `event_id` as a UUID or null. Omitting it on creation stores null; omitting it on update preserves the association, while explicit null removes it. Event-only updates are supported and preserve gifts, skills and skins. An unknown event reference returns `404 EVENT_NOT_FOUND`.

Character and cat list/create/update responses include both `event_id` and `event`. With an association, event is the complete nested event object; without one, both fields are null. CVZ readers receive this metadata through the resource listing without access to GET /cvz-events. Changes to a shared event appear on subsequent resource reads. Resource names remain unchanged; display suffixes belong to the frontend.

The API returns all characters and cats regardless of event dates. The web applies town availability using the current UTC calendar date and inclusive boundaries, keeps characters without an event visible and does not hide squad cats by event dates. Events have no socket subscription or data version; reload the affected lists after edits. WebSocket upgrades remain under `/events/:sessionId`; `/cvz-events` belongs exclusively to the game entity, with its own controller, facade, service, model, schemas and types. There is no game HTTP alias under `/events`.

The external database provides events with id, name, start_date and end_date, plus nullable event_id foreign keys on town_characters and squad_cats. PostgreSQL DATE values are projected as date-only strings. The foreign keys must be named town_characters_event_id_fkey and squad_cats_event_id_fkey for error translation. The API does not create database objects.

## Squad Cat Skins

Each skin has its own UUID and belongs to one squad cat through cat_id. Multiple skins are allowed per cat. The stored fields are id, cat_id, name and attack_percentage; names are unique within each cat. A percentage of 15 means a 15% attack bonus, without changing the cat's stored base attack. Zero is retained. The API stores only this bonus; it does not select or equip a skin for a user.

| Method and route | Contract |
| --- | --- |
| GET /squad-cat-skins | ADMIN and CVZ; returns an array with each skin's id, cat_id, name and attack_percentage |
| POST /squad-cat-skins | Both roles; receives `{ cat_id, name, attack_percentage }`; returns the persisted skin with 201 |
| PUT/PATCH /squad-cat-skins/:id | Both roles; partial update of name and attack_percentage; returns the updated skin |
| DELETE /squad-cat-skins/:id | Both roles; removes metadata and its image, returning `{ id }` |
| GET /squad-cat-skins/:id/image | Public; returns the WebP image of an existing skin |
| PUT/PATCH /squad-cat-skins/:id/image | Both roles; raw image/jpeg, image/png or image/webp up to 5 MiB; returns 204 |

Metadata requests use JSON up to 16 KiB, and mutations validate the configured origin. Names are trimmed, non-empty, at most 100 characters and preserve case. attack_percentage is a number from 0 to 999.99 with at most two decimal places. Empty updates, nulls and additional fields are rejected. The owning cat is fixed after creation; cat_id is not an update field.

Create the metadata first, obtain the returned skin id and upload its image to `/squad-cat-skins/:id/image`. The API checks that the cat exists when creating the skin and that the persisted skin exists before reading or writing its image. Images are stored under `<IMG_DIR>/squad-cat-skin-images/<skin-id>` without an extension. Changing a skin's name or percentage keeps its id and image path. Image reads are public and use no-store and nosniff.

The squad-cat listing includes `skins: [{ id, name, attack_percentage }]` alongside skills, using the same read snapshot. Skins are managed through their own endpoints, rather than edited inside the cat request. A cat without skins returns an empty array. Deleting a cat cascades the skin records and cleans its main image and all collected skin images after the transaction commits. A cleanup failure is logged with the affected identifiers while the committed deletion remains successful.

The external table must be named squad_cat_skins and provide:

| Column | Type and contract |
| --- | --- |
| id | UUID primary key, generated by the database |
| cat_id | UUID NOT NULL; foreign key to squad_cats(id), ON DELETE CASCADE |
| name | VARCHAR(100) NOT NULL |
| attack_percentage | NUMERIC(5,2) NOT NULL; validated by the API in the range above |

The unique constraint `(cat_id, name)` is named squad_cat_skins_cat_id_name_key and the foreign key is squad_cat_skins_cat_id_fkey. They map to `409 SQUAD_CAT_SKIN_NAME_ALREADY_EXISTS` and `404 SQUAD_CAT_NOT_FOUND`. Unknown skins return `404 SQUAD_CAT_SKIN_NOT_FOUND`; a persisted skin without an image returns `404 SQUAD_CAT_SKIN_IMAGE_NOT_FOUND`. The API does not create or rename database tables, enum types, constraints or existing image volumes; deploy the corresponding squad names and schema separately. These cat and skin endpoints do not publish WebSocket notices or require data_versions rows.

## Forum

The forum has independent controllers, facades, services, PostgreSQL models, schemas and owning types for forum-groups, forum-categories, forum-threads and forum-posts. All reads and participation require the access cookie and the **FORUM role**. Structure management and moderation require **ADMIN and FORUM simultaneously**. ADMIN alone and an administrative FORUM scope without the FORUM role do not grant forum access. Mutations validate the configured origin; JSON bodies are limited to 16 KiB.

| Method and route | Contract |
| --- | --- |
| GET /forum-groups | Group array ordered by position, name and id |
| GET /forum-groups/:id | One group |
| POST /forum-groups | Both roles; receives `{ name, position }`; returns 201 |
| PUT/PATCH /forum-groups/:id | Both roles; partial name/position update |
| DELETE /forum-groups/:id | Both roles; deletes the group and its cascading content; returns `{ id }` |
| GET /forum-categories | Category array ordered by position, name and id; optional group_id UUID filter |
| GET /forum-categories/:id | One category |
| POST /forum-categories | Both roles; receives `{ group_id, name, position, description?, admin_only_threads? }`; returns 201 |
| PUT/PATCH /forum-categories/:id | Both roles; partial update of those category fields |
| DELETE /forum-categories/:id | Both roles; deletes the category, its threads and posts; returns `{ id }` |
| GET /forum-threads | Paginated thread details with optional category_id, search and sort |
| GET /forum-threads/:id | Thread details with author, publication dates and post count |
| POST /forum-threads | Receives `{ category_id, title, content }`; creates an open thread and its initial post; returns 201 with thread details |
| PUT/PATCH /forum-threads/:id | Owner or administrator; edits title; only administrators may change category_id or is_locked |
| DELETE /forum-threads/:id | Owner or administrator; deletes the thread and all its posts; returns `{ id }` |
| GET /forum-posts | Requires thread_id UUID; paginated posts with the initial post first, followed by replies in creation order |
| GET /forum-posts/:id | One post with author details |
| POST /forum-posts | Receives `{ thread_id, content }`; creates a reply by the authenticated user; returns 201 |
| PUT/PATCH /forum-posts/:id | Post owner or administrator; edits `{ content }` |
| DELETE /forum-posts/:id | Post owner or administrator; deletes a reply and returns `{ id }` |

PUT and PATCH share their handlers and partial-update behavior. Unknown routes return 404 before authentication. Group/category names are trimmed, nonempty and limited to 100 characters; thread titles have a 200-character limit. Content is trimmed, must be nonempty and is returned as stored text. Schemas reject additional body fields, empty updates, invalid UUIDs and null bytes. The client cannot choose post ownership, initial-post flags or timestamps.

Group names are globally unique; category names are unique within each group. Category creation defaults description to null and admin_only_threads to false. Omitted update fields are preserved and explicit null clears the description. Positions are signed integers. A category belongs directly to a group and contains threads without intermediate subforums.

Categories with admin_only_threads allow thread creation only by users with ADMIN and FORUM; FORUM members can still read and reply to their open threads. New threads are created together with their initial post in one transaction. Their title and the initial message are stored independently. A failed initial insertion rolls back the new thread. The initial post can be edited by its author or an administrator, but cannot be deleted independently; delete the thread to remove it. Only the server creates initial posts, and the existing partial unique index prevents duplicates.

Closing a thread prevents all new replies, including those from administrators, while preserving reads and edits of existing contributions under the same ownership rules. Only administrators with FORUM can close, reopen or move threads. Publication and moderation lock the thread row inside their transaction; thread creation locks its category before checking publication permissions. Existing post ownership is checked again after acquiring the thread lock. Deleting a user preserves their content with user_id and author set to null; only administrators can then manage it.

Thread and post pagination accepts page (default 1) and limit (default 20, maximum 100). Responses have `{ data, total, page, limit }`, with rows and totals read from the same repeatable-read snapshot. Thread ordering defaults to sort=latest_activity, descending by the latest remaining post's creation date; sort=created_at uses the initial post's creation date. Thread id breaks ties. Editing a post preserves its created_at and sets updated_at; it does not count as a new publication. Deleting a reply naturally recalculates the latest activity from remaining posts.

Use `GET /forum-threads?search=guia` for a literal title substring match that ignores case and accents. The query accepts up to 200 characters after trimming. An empty value has the same effect as omitting search. The category and search filters apply to the page and its total. Title normalization uses PostgreSQL's built-in Unicode functions with UTF-8 server encoding.

Thread details include id, category_id, title, is_locked, author, created_at, last_activity_at and post_count. Author is `{ id, username }` or null. Post responses include id, thread_id, user_id, content, is_initial, created_at, updated_at and author. Publication dates are derived from forum_posts because forum_threads does not contain timestamp columns. Existing malformed external threads without an initial post can have null author and dates; the API does not create such threads.

Missing resources use FORUM_GROUP_NOT_FOUND, FORUM_CATEGORY_NOT_FOUND, FORUM_THREAD_NOT_FOUND or FORUM_POST_NOT_FOUND (404). Duplicate names use FORUM_GROUP_NAME_ALREADY_EXISTS or FORUM_CATEGORY_NAME_ALREADY_EXISTS (409). Restricted category creation returns FORUM_CATEGORY_ADMIN_ONLY (403), and ownership/moderation denials use ACL_PERMISSION_DENIED (403). Closed-thread replies return FORUM_THREAD_LOCKED (409); independent initial-post deletion returns FORUM_INITIAL_POST_REQUIRED (409). The partial unique index maps to FORUM_INITIAL_POST_ALREADY_EXISTS (409). Validation uses the standard VALIDATION_FAILED field details.

The module uses the existing forum_groups, forum_categories, forum_threads and forum_posts tables, their cascading hierarchy foreign keys, the nullable author foreign key with ON DELETE SET NULL, and forum_posts_thread_id_initial_idx. User role persistence requires FORUM in the existing user_role_enum. The API does not create database objects, portal endpoints, forum sockets or forum data_versions rows.

## Forum Images

Forum members can attach JPEG, PNG and WebP images to any existing post, including an initial post. Each attachment belongs to the authenticated uploader. Forum members can list and read attachments. The uploader can delete their own attachment, and administrators with FORUM can moderate attachments from other users. Attachment writes use the usual origin check.

| Method and route | Contract |
| --- | --- |
| `POST /forum-posts/:id/images` | Raw `image/jpeg`, `image/png` or `image/webp` bytes, one image per request, up to 5 MiB. Returns `201` with `{ userId, imageId }`. |
| `GET /forum-posts/:id/images` | Returns an array of `{ userId, imageId }` pairs. |
| `GET /forum-posts/:id/images/:userId/:imageId` | Returns the stored bytes as `image/webp` with `Cache-Control: no-store`. |
| `DELETE /forum-posts/:id/images/:userId/:imageId` | Uploader or moderator. Returns `204`. |

The API validates the declared format and sends JPEG and PNG over HTTP to the standalone `image-converter` service. Valid WebP uploads are stored byte for byte, preserving their original dimensions. The converter uses the FFmpeg WebP encoder from the reference thumbnail service and produces a single frame at quality 90. The image is resized to fit 1600 × 1600 pixels when needed, preserving aspect ratio. Decoding is limited to 25 megapixels, 15 seconds and 5 MiB of converted output per request. Each image is saved atomically at `IMG_DIR/forum-images/<post_id>/<user_id>/<image_uuid>` without an extension.

Run `image-converter` as a separate process on the API's private network. Install its dependencies with `pnpm --dir image-converter install --frozen-lockfile`, build with `pnpm --dir image-converter build` and start it with `pnpm --dir image-converter start`. Its `PORT` defaults to 8001. Set `IMAGE_CONVERTER_URL` in the API to the converter's internal HTTP origin. It defaults to `http://127.0.0.1:8001` for local development. The internal `POST /images/webp` endpoint accepts raw JPEG or PNG and returns WebP bytes. Keep that endpoint on the private network. FFmpeg is installed with the converter package.

The upload returns `415 FORUM_IMAGE_TYPE_UNSUPPORTED` for unsupported media types, `400 VALIDATION_FAILED` for mismatched signatures, `422 FORUM_IMAGE_INVALID` when conversion fails and `413 PAYLOAD_TOO_LARGE` for excess input or output size. A missing attachment returns `404 FORUM_IMAGE_NOT_FOUND`. Trying to delete another uploader's attachment without moderation permissions returns `403 ACL_PERMISSION_DENIED`.

Attachment paths depend on the post ID, so moves between categories or groups preserve the path. Deleting a thread, category or group collects its post IDs before the database cascade and removes their directories after the transaction commits. Direct post deletion cleans its own directory. Deleting a user preserves their posts and attachments. Cleanup failures are logged.

## Project Structure

```text
src/
    config/
    controllers/
    facades/
        impl/
    mappers/
        impl/
    middlewares/
    models/
        impl/
            postgres/
                squad-cat-skills/
                squad-cat-skins/
                squad-cats/
                character-gifts/
                gifts/
                town-characters/
                user-character-interactions/
                forum-groups/
                forum-categories/
                forum-threads/
                forum-posts/
                cvz-events/
                cvz-clan-members/
                data-versions/
                refresh-tokens/
                user-roles/
                users/
    routes/
    schemas/
        common/
    services/
        impl/
    types/
        squad-cat-skills/
        squad-cat-skins/
        squad-cats/
        app/
        auth/
        character-images/
        character-gifts/
        gifts/
        town-characters/
        user-character-interactions/
        config/
        forum-groups/
        forum-categories/
        forum-threads/
        forum-posts/
        forum-images/
        image-conversion/
        cvz-events/
        cvz-clan-members/
        data-versions/
        express/
        logger/
        log-records/
        refresh-tokens/
        socket-sessions/
        user-roles/
        users/
        utils/
    utils/
        connection/
            postgres/
                postgres-socket-notifications.ts
        error/
            postgres/
        logger/
        gateways/
            impl/
        token-providers/
            impl/
        storage/
            impl/
        socket-subscription-utils.ts
        validate-utils.ts
        zod-utils.ts
        postgres-db-utils.ts
    app.ts
    server-postgres.ts
tests/
    config/
    facades/
    fixtures/
    http/
    mappers/
    middlewares/
    schemas/
    services/
    utils/
        connection/
            postgres/
        logger/
        token-providers/
        storage/
            impl/
        postgres-db-utils.test.ts
```

## Design Principles

- Keep each layer focused on one responsibility.
- Make dependencies and configuration explicit.
- Keep reusable infrastructure separate from domain rules.
- Prefer readable code and simple solutions.
- Preserve diagnostic details while protecting credentials.
- Test behavior through the contracts exposed by each component.

## Status and Roadmap

Actively developed. The following checklist reflects the modules currently present in this repository state.

- [x] Express and TypeScript foundation
- [x] Persistent JSON logging
- [x] PostgreSQL infrastructure
- [x] Centralized validation and API errors
- [x] Resource version tracking
- [x] User and role management
- [x] Cookie-based authentication and refresh tokens
- [x] User administration endpoints
- [x] Primary and secondary account linking
- [x] Authenticated WebSocket sessions
- [x] Transactional notifications across API replicas
- [x] Log browsing and real-time subscriptions
- [x] Shared WebP image storage
- [x] Town characters and gifts
- [x] Daily character interactions
- [x] Squad cats, skills and persistent skins
- [x] Shared calendar events and resource associations
- [x] CVZ clan progression integrated with users
- [x] Forum groups, categories, threads, posts and moderation

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
