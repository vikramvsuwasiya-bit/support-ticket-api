# Database schema

The API uses MongoDB through Mongoose. Schemas are defined in `src/models` and MongoDB collections are created automatically when records are first written.

## `users` collection

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB primary identifier |
| `name` | String | Required, trimmed, 2–80 characters |
| `email` | String | Required, lowercase, unique |
| `passwordHash` | String | Required bcrypt hash; excluded from normal queries and API responses |
| `role` | String | `user` or `admin`; defaults to `user` |
| `createdAt` | Date | Automatically recorded |

## `tickets` collection

| Field | Type | Rules |
| --- | --- | --- |
| `_id` | ObjectId | MongoDB primary identifier |
| `ownerId` | ObjectId | Required reference to `users._id`; indexed |
| `title` | String | Required, trimmed, 3–120 characters |
| `description` | String | Required, trimmed, 10–2000 characters |
| `status` | String | `OPEN`, `IN_PROGRESS`, or `RESOLVED`; defaults to `OPEN` |
| `createdAt` | Date | Automatically recorded |
| `updatedAt` | Date | Automatically updated |

Indexes: `users.email` is unique. Tickets use indexes on `ownerId`, `status`, and `{ ownerId, createdAt }` to support ownership-scoped lists, filtering, and newest-first pagination.

Relationship enforcement is performed by the API: a ticket stores its owner ID, and controllers enforce that only the owner or an administrator can read it. MongoDB is a document database, so it does not provide foreign-key constraints; the server-side authorization check is the ownership control.
