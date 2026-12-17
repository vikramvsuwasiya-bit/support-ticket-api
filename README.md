# Support Ticket API

A small Express + MongoDB backend for a Flutter customer-support app. It exposes JSON endpoints under `/api/v1`, uses JWT bearer tokens, and keeps all ownership and role checks on the server.

For a reviewer-ready overview, see [SUBMISSION.md](./SUBMISSION.md). Database fields and indexes are documented in [docs/database-schema.md](./docs/database-schema.md).

## Stack and layout

- Node.js / Express, MongoDB / Mongoose, JWT, bcrypt
- `src/models` holds persistent data models.
- `src/controllers` contains request handling.
- `src/routes` maps HTTP routes to controllers.
- `src/middleware` contains authentication, authorization, validation, and errors.
- `tests` contains API-level automated tests.

## Setup

1. Install Node.js 18+ and run MongoDB locally, or use Docker.
2. Copy `.env.example` to `.env` and set a long, private `JWT_SECRET`.
3. Install and start:

```bash
npm install
npm run seed
npm run dev
```

The API listens on `http://localhost:3000`. Check it with `GET /health`. `GET /status` provides a deployment-friendly readiness response with the API version, uptime, runtime environment, and MongoDB connection state. It returns `503` when MongoDB is unavailable.

To start the database and API with Docker instead:

```bash
docker compose up --build
```

## Deploying to Hostinger

This project is ready for a Hostinger **Node.js** deployment. It needs a Hostinger Business or Cloud plan with Node.js support; static hosting cannot run this API.

1. Create or select the `hbapi.vikramsuwasiya.com` website/subdomain in hPanel. If the parent domain uses DNS outside Hostinger, point the subdomain using the exact DNS target shown in hPanel; do not replace the domain's existing mail records.
2. In the website's **Advanced → Git** section, connect GitHub and select `vikramvsuwasiya-bit/support-ticket-api`, branch `main`, and the repository root directory.
3. In the Node.js application settings, select Node.js 20, set the entry file to `src/server.js`, and use `npm start` as the start command. Run the first build/deploy from hPanel; later pushes to `main` can use Git auto-deploy.
4. Add these environment variables in hPanel (never commit them):

```text
MONGODB_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<a long, unique random secret>
JWT_EXPIRES_IN=1h
NODE_ENV=production
```

Hostinger provides `PORT` itself, so do not hard-code it. After the build completes and SSL is active, verify `https://hbapi.vikramsuwasiya.com/status`. The API root at `/` also returns a small service status response.

Run the automated acceptance tests with `npm test`. The test suite creates its own temporary in-memory MongoDB and does not touch the configured database.

## Seed data

`npm run seed` safely creates/updates two customers (`alice@example.com`, `bob@example.com`; password `User12345!`), an administrator, and one ticket. Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before seeding. Public registration always creates a `user`; it does not accept a role field.

## API quick reference

The full, importable contract is [openapi.yaml](./openapi.yaml). A ready-to-import [Postman collection](./postman_collection.json) is also included. Use either in Postman, Insomnia, or Swagger Editor.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/me` | Authenticated |
| POST | `/api/v1/tickets` | Authenticated |
| GET | `/api/v1/tickets?status=OPEN&page=1&limit=20` | Authenticated |
| GET | `/api/v1/tickets/:id` | Owner or admin |
| PATCH | `/api/v1/tickets/:id/status` | Admin only |

Example login request:

```json
{ "email": "alice@example.com", "password": "User12345!" }
```

Example login response:

```json
{
  "accessToken": "eyJ...",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": { "id": "...", "name": "Alice Customer", "email": "alice@example.com", "role": "user", "createdAt": "..." }
}
```

Create a ticket by sending `Authorization: Bearer <accessToken>` and this body:

```json
{ "title": "Cannot reset password", "description": "The password reset email does not arrive." }
```

Ticket status is deliberately one-way: `OPEN → IN_PROGRESS → RESOLVED`. Only an admin may request a status change.

## Notes for the Flutter client

Store the access token securely and add it to every protected call as `Authorization: Bearer <token>`. Tokens expire according to `JWT_EXPIRES_IN` (one hour by default). On `401`, clear the token and ask the user to sign in again; there is intentionally no refresh-token endpoint in this small core API.

Ticket lists return `{ tickets, pagination }`. Use `pagination.page`, `limit`, `total`, and `totalPages` to decide whether another page exists. All failures share this shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "title must be between 3 and 120 characters" } }
```

Display the message to users where suitable and branch on the code where necessary. Retry only safe read requests for transient network failures; do not blindly retry ticket creation because this core API does not implement idempotency keys.

## Security and implementation decisions

Passwords are hashed with bcrypt before storage. JWT secrets and database URLs come from environment variables. Requests are validated before use, duplicate emails are rejected, Mongoose handles parameterized database operations, and cross-user ticket lookup returns `404` rather than revealing its existence. Helmet and a general API rate limit are included as small production-minded extras.

For a production deployment, the first improvement I would prioritize is refresh-token rotation with device/session revocation, followed by a shared rate-limit store and request logging/monitoring.

## Assumptions and known limitations

- Public registration always creates a regular user. The seed script is the safe administrator-account path.
- The status workflow is one-way: `OPEN → IN_PROGRESS → RESOLVED`.
- Access tokens expire; there is no refresh-token rotation in this time-boxed core version.
- Ticket creation is not idempotent, so a mobile client should not blindly retry an uncertain create request.
- MongoDB/Mongoose provides the persistent schema and indexes; it does not use SQL migrations.

## AI Assistance Disclosure

AI-assisted development tools were used to assist with
automated test case generation, technical documentation,
and the creation of the OpenAPI specification (openapi.yaml) & Postman Collection.
