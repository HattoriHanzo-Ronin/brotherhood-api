# Brotherhood API

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D24.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-black?logo=express)
![Vitest](https://img.shields.io/badge/Vitest-Testing-6E9F18?logo=vitest)
[![pnpm](https://img.shields.io/badge/pnpm-12.x-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **The backend foundation for the Brotherhood platform, built around shared services, game integrations and a layered Node.js architecture.**

Brotherhood API is being assembled incrementally. The current foundation provides the Express application, explicit runtime configuration and persistent JSON logging. Authentication, user management, real-time communication and the Cats VS Zombies integration are introduced through the modules listed in the roadmap.

## Why this project?

Brotherhood API brings common platform services and game-specific modules into one backend. The goal is to keep HTTP handling, business rules and infrastructure separate so new modules can reuse the same foundations.

## Features

| Area | Current implementation |
| --- | --- |
| HTTP Foundation | Express 5 application with separate application setup and server startup |
| Configuration | Validated environment variables for the HTTP server and logger |
| Logging | Persistent JSON records organized by UTC month and date |
| Diagnostics | Error serialization, cause chains and sensitive-data redaction |
| Retention | Startup cleanup and scheduled weekly cleanup in UTC |
| Testing | Vitest coverage for environment validation and file logging |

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

`src/app.ts` configures Express and the shared HTTP middleware. `src/server.ts` composes the current startup dependencies and starts the HTTP server. Infrastructure components are grouped by responsibility under `src/utils`, with their contracts and configuration types under `src/types`.

Project conventions are defined in [ai-context.md](ai-context.md).

## Getting Started

### Requirements

- Node.js 24 or later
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

The start script loads `.env` when present. All variables below are required; missing or invalid values prevent startup. The values in `.env.example` are examples rather than application defaults.

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port, from 1 to 65535 |
| `LOG_LEVEL` | Minimum level to write: `debug`, `info`, `warn` or `error` |
| `LOG_DIRECTORY` | Directory used to store log files |
| `LOG_RETENTION_WEEKS` | Number of completed UTC calendar weeks to retain, at least 1 |
| `LOG_CLEANUP_WEEKDAY` | UTC cleanup weekday, from 0 for Sunday to 6 for Saturday |
| `LOG_CLEANUP_HOUR` | UTC cleanup hour, from 0 to 23 |

The process must be able to create and write files under `LOG_DIRECTORY`.

### Building and Running

```bash
pnpm build
pnpm start
```

TypeScript compiles to `dist/`. Rebuild after changing source files before starting the API again.

### Testing

```bash
pnpm test
pnpm typecheck
pnpm lint
```

Tests currently cover environment validation, JSON log output, level filtering, file rotation, retention, scheduled cleanup and diagnostic sanitization.

## Logging

Logs are appended to daily UTC files:

```text
<LOG_DIRECTORY>/YYYY-MM/YYYY-MM-DD.log
```

Each record includes a timestamp, level, service, source, event and message. Optional context and error fields preserve diagnostic information, including error causes. Credentials and other sensitive values are redacted before writing.

Context fields can be separated by newline characters within the JSON value. Each complete record occupies one line in the file.

Cleanup runs when the logger is initialized and then weekly at the configured UTC weekday and hour. Files older than the retention cutoff are removed; unrelated files are preserved.

## Project Structure

```text
src/
    config/
    middlewares/
    types/
        config/
        logger/
    utils/
        logger/
    app.ts
    server.ts
tests/
    config/
    utils/
        logger/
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
- [ ] PostgreSQL infrastructure
- [ ] Centralized validation and API errors
- [ ] Resource version tracking
- [ ] User and role management
- [ ] Cookie-based authentication and refresh tokens
- [ ] User administration endpoints
- [ ] Primary and secondary account linking
- [ ] Authenticated WebSocket sessions
- [ ] Transactional notifications across API replicas
- [ ] Log browsing and real-time subscriptions
- [ ] Shared WebP image storage
- [ ] Town characters, gifts and daily interactions
- [ ] Battle cats and skills

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
