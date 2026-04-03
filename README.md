# Zorvyn — Finance Data Processing & Access Control Backend

A RESTful backend API for a finance dashboard system with role-based access control, financial record management, and aggregated analytics.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Runtime | Node.js + TypeScript | Type safety, strong ecosystem |
| Framework | Express 4 | Stable, minimal, widely understood |
| ORM | Prisma | Type-safe queries, great migration tooling |
| Database | PostgreSQL | ACID guarantees, ideal for financial data |
| Auth | JWT (access + refresh tokens) | Stateless, supports token rotation |
| Validation | Zod | TypeScript-native, schemas infer types |
| Testing | Jest + Supertest | Unit + integration tests |
| Docs | Swagger / OpenAPI 3 | Auto-generated from JSDoc annotations |

---

## Architecture

```
src/
├── modules/          # Feature modules (auth, users, transactions, dashboard)
│   └── <module>/
│       ├── *.routes.ts       # Express routes + Swagger annotations
│       ├── *.controller.ts   # Request/response handling
│       ├── *.service.ts      # Business logic
│       ├── *.repository.ts   # Database access (wraps Prisma)
│       ├── *.validation.ts   # Zod schemas
│       └── *.test.ts         # Unit tests
├── middleware/       # authenticate, authorize, validate, rateLimiter, errorHandler
├── common/           # Shared types, errors, pagination, response helpers
├── utils/            # jwt, hash, logger
└── config/           # env config, Prisma singleton, Swagger config
```

**Request flow:** `Route → validate → authenticate → authorize → Controller → Service → Repository → Prisma`

---

## Database Schema

```
users            id, email, passwordHash, firstName, lastName, role, isActive, deletedAt
transactions     id, userId, amount(Decimal 12,2), type, category, date, notes, deletedAt
refresh_tokens   id, token, userId, expiresAt
```

- **Soft delete** on `users` and `transactions` via `deletedAt` (repositories always filter `deletedAt IS NULL`)
- **`Decimal(12,2)`** for money amounts — never float
- **Composite indexes** `(userId, date)` and `(userId, type, date)` for fast dashboard aggregations

---

## Roles & Access Control

| Action | VIEWER | ANALYST | ADMIN |
|---|:---:|:---:|:---:|
| View own transactions | ✅ | ✅ | ✅ |
| Create / edit / delete transactions | ❌ | ❌ | ✅ |
| Dashboard summary & analytics | ❌ | ✅ | ✅ |
| View any user's data (via `userId` param) | ❌ | ❌ | ✅ |
| List / manage users | ❌ | ❌ | ✅ |

RBAC is enforced in the `authorize(Role...)` middleware applied per-route.

---

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your PostgreSQL connection string and secrets:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/zorvyn"
TEST_DATABASE_URL="postgresql://user:password@localhost:5432/zorvyn_test"

JWT_ACCESS_SECRET=your-secret-at-least-16-chars
JWT_REFRESH_SECRET=your-other-secret-at-least-16-chars
```

### 3. Run database migrations

```bash
npx prisma migrate dev
```

### 4. Seed the database

```bash
npm run db:seed
```

Creates three default accounts:

| Email | Password | Role |
|---|---|---|
| admin@zorvyn.com | Admin1234 | ADMIN |
| analyst@zorvyn.com | Analyst1234 | ANALYST |
| viewer@zorvyn.com | Viewer1234 | VIEWER |

### 5. Start the server

```bash
npm run dev        # development with hot reload
npm run build && npm start   # production
```

Server starts at `http://localhost:3000`

---

## API Reference

Interactive docs: **`http://localhost:3000/api/docs`**

### Base URL: `/api/v1`

---

### Auth

| Method | Path | Description | Auth |
|---|---|---|---|
| POST | `/auth/register` | Register new user | Public |
| POST | `/auth/login` | Login → access + refresh tokens | Public |
| POST | `/auth/refresh` | Rotate refresh token | Public |
| POST | `/auth/logout` | Revoke refresh token | Required |

**Login response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

Use `Authorization: Bearer <accessToken>` on all protected routes.

---

### Users

| Method | Path | Description | Role |
|---|---|---|---|
| GET | `/users/me` | Current user profile | Any |
| GET | `/users` | List users (paginated) | Admin |
| GET | `/users/:id` | Get user by ID | Admin or self |
| PATCH | `/users/:id` | Update profile | Admin or self |
| PATCH | `/users/:id/role` | Change role | Admin |
| PATCH | `/users/:id/status` | Activate/deactivate | Admin |
| DELETE | `/users/:id` | Soft delete | Admin |

**Query params for `GET /users`:** `page`, `limit`, `role`, `isActive`, `search`

---

### Transactions

| Method | Path | Description | Role |
|---|---|---|---|
| GET | `/transactions` | List with filters | Viewer+ |
| GET | `/transactions/:id` | Get single | Viewer+ |
| POST | `/transactions` | Create | Admin |
| PATCH | `/transactions/:id` | Update | Admin |
| DELETE | `/transactions/:id` | Soft delete | Admin |

**Query params for `GET /transactions`:**

| Param | Type | Description |
|---|---|---|
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Results per page (default: 20, max: 100) |
| `type` | `INCOME` \| `EXPENSE` | Filter by type |
| `category` | string | Partial category match |
| `dateFrom` | `YYYY-MM-DD` | Start of date range |
| `dateTo` | `YYYY-MM-DD` | End of date range |
| `search` | string | Full-text search on notes |
| `sortBy` | `date` \| `amount` \| `category` \| `createdAt` | Sort field |
| `sortOrder` | `asc` \| `desc` | Sort direction |
| `userId` | UUID | Admin only: view another user's transactions |

**Create transaction body:**
```json
{
  "amount": 1500.00,
  "type": "INCOME",
  "category": "Salary",
  "date": "2024-01-31",
  "notes": "Optional description"
}
```

---

### Dashboard (Analyst+)

All endpoints accept optional `dateFrom`, `dateTo` (YYYY-MM-DD) and `userId` (Admin only) query params.

| Method | Path | Description |
|---|---|---|
| GET | `/dashboard/summary` | Total income, expenses, net balance, counts |
| GET | `/dashboard/category-totals` | Income/expense breakdown per category |
| GET | `/dashboard/trends/monthly` | Monthly income/expense aggregation |
| GET | `/dashboard/trends/weekly` | Weekly income/expense aggregation |
| GET | `/dashboard/recent-activity` | Last N transactions (default 10, max 50) |

**Summary response:**
```json
{
  "success": true,
  "data": {
    "totalIncome": 27700,
    "totalExpenses": 8265,
    "netBalance": 19435,
    "transactionCount": 19,
    "incomeCount": 8,
    "expenseCount": 11
  }
}
```

**Monthly trends response:**
```json
{
  "success": true,
  "data": [
    { "period": "2024-01", "income": 9700, "expense": 3770, "net": 5930 },
    { "period": "2024-02", "income": 8500, "expense": 3585, "net": 4915 }
  ]
}
```

---

## Error Responses

All errors follow this shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "field": "amount", "message": "Amount must be positive" }
    ]
  }
}
```

| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid request body/query/params |
| `BAD_REQUEST` | 400 | Invalid business logic operation |
| `UNAUTHORIZED` | 401 | Missing or invalid token |
| `FORBIDDEN` | 403 | Insufficient role permissions |
| `NOT_FOUND` | 404 | Resource does not exist |
| `CONFLICT` | 409 | Duplicate unique value |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server error |

---

## Running Tests

```bash
# All tests (unit + integration)
npm test

# Integration tests only
npm run test:integration

# With coverage
npm run test:coverage

# Watch mode
npm run test:watch
```

**Test database setup:** Integration tests run against `TEST_DATABASE_URL`. The global setup runs `prisma migrate deploy` automatically. Each test clears the database before running.

**Unit tests** mock the repository layer and test business logic in isolation:
- `auth.test.ts` — registration, login, token refresh, edge cases
- `users.test.ts` — permission guards, self-modification prevention
- `transactions.test.ts` — ownership scoping, access control
- `dashboard.test.ts` — userId scoping, limit clamping, date range passing

**Integration tests** use Supertest with a live PostgreSQL database:
- `auth.integration.test.ts` — full auth flow including token rotation
- `users.integration.test.ts` — full CRUD with role checks
- `transactions.integration.test.ts` — filtering, pagination, search, soft delete
- `dashboard.integration.test.ts` — exact aggregation verification against seeded data
- `rbac.integration.test.ts` — full RBAC matrix (every endpoint × every role)

---

## Rate Limiting

| Scope | Limit |
|---|---|
| All routes | 100 requests / minute per IP |
| `/auth/register`, `/auth/login` | 10 requests / minute per IP |

Configurable via `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, and `AUTH_RATE_LIMIT_MAX` in `.env`.

---

## Assumptions & Design Decisions

1. **Transaction ownership:** Transactions are always created and scoped to the requesting user. Admins can view or modify any user's transactions by passing `?userId=<uuid>`.

2. **Viewer vs. Analyst on transactions:** Both Viewer and Analyst can read transactions and their own data. Analysts additionally have access to dashboard aggregations. Only Admins can create/update/delete transactions. This reflects a read-heavy dashboard system where the Admin manages financial entries.

3. **Soft delete over hard delete:** Both users and transactions use soft delete (`deletedAt` timestamp). This preserves audit history and prevents orphaned foreign keys. All repository queries filter `deletedAt IS NULL` by default.

4. **Refresh token rotation:** Each use of a refresh token deletes the old one and issues a new one. This limits the blast radius if a refresh token is stolen — re-use of the old token returns 401.

5. **Raw SQL for trends:** Prisma's `groupBy` does not support `DATE_TRUNC`. Monthly and weekly trend queries use `$queryRaw` with parameterized conditions. User IDs are validated as UUIDs by Zod before reaching the query to prevent injection.

6. **Password rules:** Minimum 8 characters, at least one uppercase letter, at least one number. Balances security with usability for an assessment context.

7. **No auto-expiry cleanup:** Expired refresh tokens accumulate in the database. In production, a scheduled job (cron or pg_cron) would purge them. This is intentionally omitted as out of scope for this assessment.

---

## Project Structure Summary

```
zorvyn/
├── prisma/              schema.prisma, seed.ts, migrations/
├── src/
│   ├── app.ts           Express app factory
│   ├── server.ts        Entry point
│   ├── config/          Env validation, Prisma client, Swagger
│   ├── modules/         auth/ users/ transactions/ dashboard/
│   ├── middleware/       authenticate authorize validate rateLimiter errorHandler
│   ├── common/          errors types pagination response enums
│   └── utils/           jwt hash logger
└── tests/
    ├── helpers.ts        Test factories and auth helpers
    ├── setup.ts          Per-test DB cleanup
    ├── globalSetup.ts    Migrate test DB before suite
    └── integration/      Auth, Users, Transactions, Dashboard, RBAC matrix
```
#   z o r v y n  
 