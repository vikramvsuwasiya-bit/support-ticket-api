# Backend Developer Assessment — Submission

## Project

**Support Ticket API** — REST backend for a Flutter customer-support application.

- Repository: [vikramvsuwasiya-bit/support-ticket-api](https://github.com/vikramvsuwasiya-bit/support-ticket-api)
- Live API base URL: `https://hbapi.vikramsuwasiya.com/api/v1`
- Technology: Node.js, Express, MongoDB Atlas/Mongoose, JWT, bcrypt

## How to run locally

```bash
cp .env.example .env
npm install
npm run seed
npm run dev
```

Run the automated test suite:

```bash
npm test
```

The seed command adds two users (`alice@example.com`, `bob@example.com`), one administrator, and one sample ticket. See `.env.example` for the configurable administrator credentials.

## Submission checklist

| Requirement | Included |
| --- | --- |
| Source code and dependency manifest | `src/`, `package.json`, `package-lock.json` |
| Environment template with no secrets | `.env.example` |
| Persistent database schema | Mongoose models in `src/models/`; [database schema notes](docs/database-schema.md) |
| Setup, run, test, assumptions, and limitations | [README.md](README.md) |
| API collection/specification | [OpenAPI specification](openapi.yaml) and [Postman collection](postman_collection.json) |
| Sample seed data | `npm run seed` / `src/seed.js` |
| Automated tests | `tests/api.test.js` |

## Automated test coverage

The test suite uses a temporary in-memory MongoDB instance and verifies:

1. Successful registration, login, and authenticated profile access.
2. Missing token and invalid login credentials are rejected.
3. One user cannot fetch another user's ticket.
4. Only an administrator can update ticket status; invalid lifecycle transitions fail.
5. `/status` reports API and database health.

## Architecture

```text
src/
  config/       MongoDB connection setup
  controllers/  Request handling and business rules
  middleware/   Authentication, roles, validation, error handling
  models/       User and Ticket Mongoose schemas
  routes/       HTTP endpoint definitions
  utils/        JWT, async-handler, and API error helpers
```

Authentication flow: a user logs in with email and password; the password hash is verified using bcrypt; the API returns an expiring JWT. Protected routes require `Authorization: Bearer <token>`. The authentication middleware verifies the JWT, loads the current user, and the route/controller applies ownership and administrator-role checks.

## API assumptions and limitations

- Public registration always creates a `user`; administrator accounts are created safely through the seed script.
- Ticket status is intentionally one-way: `OPEN → IN_PROGRESS → RESOLVED`.
- Access tokens expire after the configured `JWT_EXPIRES_IN` duration. This core implementation does not include refresh-token rotation.
- Ticket creation has no idempotency-key support, so mobile clients should not blindly retry an uncertain create request.
- MongoDB collection schemas and indexes are managed by Mongoose; a SQL-style migration folder is not applicable to this document database implementation.

## Production improvement priority

The first production improvement would be refresh-token rotation with device/session revocation. This allows users to remain signed in securely while supporting logout from compromised or retired devices.

## AI Assistance Disclosure

AI-assisted development tools were used to assist with
automated test case generation, technical documentation,
and the creation of the OpenAPI specification (openapi.yaml) & Postman Collection.

