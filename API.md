# Zorvyn Finance API — Reference

**Base URL:** `http://localhost:3000/api/v1`  
**Content-Type:** `application/json`  
**Interactive Docs:** `http://localhost:3000/api/docs` (Swagger UI)

---

## Authentication

All protected endpoints require a JWT access token in the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

| Token | Lifetime | Purpose |
|---|---|---|
| `accessToken` | 15 minutes | Authenticate API requests |
| `refreshToken` | 7 days | Obtain a new access token |

Obtain tokens via `POST /auth/login`. Refresh tokens are rotated on every use — the old token is invalidated immediately.

---

## Roles

| Role | Description |
|---|---|
| `VIEWER` | Read own transactions only |
| `ANALYST` | Read own transactions + dashboard analytics |
| `ADMIN` | Full access — all users, transactions, and management |

---

## Test Credentials

| Email | Password | Role |
|---|---|---|
| admin@zorvyn.com | Admin1234 | ADMIN |
| analyst@zorvyn.com | Analyst1234 | ANALYST |
| viewer@zorvyn.com | Viewer1234 | VIEWER |

---

## Auth

### POST `/auth/register`

Register a new user account.

**Auth:** Public

**Request body:**

```json
{
  "email": "jane@example.com",
  "password": "Secret1234",
  "firstName": "Jane",
  "lastName": "Doe"
}
```

| Field | Type | Rules |
|---|---|---|
| `email` | string | Valid email format |
| `password` | string | Min 8 chars, 1 uppercase, 1 number |
| `firstName` | string | 1–50 characters |
| `lastName` | string | 1–50 characters |

**Response `201`:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "a1b2c3d4-...",
      "email": "jane@example.com",
      "firstName": "Jane",
      "lastName": "Doe",
      "role": "VIEWER",
      "isActive": true,
      "createdAt": "2024-01-15T10:00:00.000Z"
    },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** `400` VALIDATION_ERROR, `409` CONFLICT (email already registered)

---

### POST `/auth/login`

Login and receive a token pair.

**Auth:** Public

**Request body:**

```json
{
  "email": "admin@zorvyn.com",
  "password": "Admin1234"
}
```

**Response `200`:**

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

**Errors:** `400` VALIDATION_ERROR, `401` UNAUTHORIZED (wrong credentials or inactive account)

---

### POST `/auth/refresh`

Rotate refresh token and receive a new token pair.

**Auth:** Public

**Request body:**

```json
{
  "refreshToken": "eyJ..."
}
```

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors:** `401` UNAUTHORIZED (invalid, expired, or already-used token)

---

### POST `/auth/logout`

Revoke the refresh token.

**Auth:** Required

**Request body:**

```json
{
  "refreshToken": "eyJ..."
}
```

**Response `204`:** No content

---

## Users

### GET `/users/me`

Get the currently authenticated user's profile.

**Auth:** Required | **Role:** Any

**Response `200`:**

```json
{
  "success": true,
  "data": {
    "id": "a1b2c3d4-...",
    "email": "admin@zorvyn.com",
    "firstName": "Admin",
    "lastName": "User",
    "role": "ADMIN",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

---

### GET `/users`

List all users with pagination and filtering.

**Auth:** Required | **Role:** ADMIN only

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number |
| `limit` | integer | 20 | Results per page (max 100) |
| `role` | `VIEWER` \| `ANALYST` \| `ADMIN` | — | Filter by role |
| `isActive` | `true` \| `false` | — | Filter by active status |
| `search` | string | — | Search by name or email |

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": "a1b2c3d4-...",
      "email": "viewer@zorvyn.com",
      "firstName": "Viewer",
      "lastName": "User",
      "role": "VIEWER",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 3,
    "totalPages": 1,
    "hasNext": false,
    "hasPrev": false
  }
}
```

---

### GET `/users/:id`

Get a single user by ID.

**Auth:** Required | **Role:** ADMIN or the user themselves

**Response `200`:** Same shape as a single item from `GET /users`.

**Errors:** `403` FORBIDDEN, `404` NOT_FOUND

---

### PATCH `/users/:id`

Update a user's profile fields.

**Auth:** Required | **Role:** ADMIN or the user themselves

**Request body** (all fields optional):

```json
{
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane.smith@example.com"
}
```

**Response `200`:** Updated user object.

**Errors:** `400` VALIDATION_ERROR, `403` FORBIDDEN, `404` NOT_FOUND, `409` CONFLICT (email taken)

---

### PATCH `/users/:id/role`

Change a user's role.

**Auth:** Required | **Role:** ADMIN only

> Admins cannot change their own role.

**Request body:**

```json
{
  "role": "ANALYST"
}
```

`role` must be one of: `VIEWER`, `ANALYST`, `ADMIN`

**Response `200`:** Updated user object.

**Errors:** `400` BAD_REQUEST (self-modification), `403` FORBIDDEN, `404` NOT_FOUND

---

### PATCH `/users/:id/status`

Activate or deactivate a user.

**Auth:** Required | **Role:** ADMIN only

> Admins cannot deactivate themselves.

**Request body:**

```json
{
  "isActive": false
}
```

**Response `200`:** Updated user object.

**Errors:** `400` BAD_REQUEST (self-modification), `403` FORBIDDEN, `404` NOT_FOUND

---

### DELETE `/users/:id`

Soft-delete a user (sets `deletedAt`, does not remove from database).

**Auth:** Required | **Role:** ADMIN only

> Admins cannot delete themselves.

**Response `204`:** No content.

**Errors:** `400` BAD_REQUEST (self-deletion), `403` FORBIDDEN, `404` NOT_FOUND

---

## Transactions

### GET `/transactions`

List transactions with filtering, sorting, and pagination.

**Auth:** Required | **Role:** VIEWER, ANALYST, ADMIN

> Non-admins see only their own transactions. Admins can pass `userId` to view another user's transactions.

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number |
| `limit` | integer | 20 | Results per page (max 100) |
| `type` | `INCOME` \| `EXPENSE` | — | Filter by type |
| `category` | string | — | Partial match on category name |
| `dateFrom` | `YYYY-MM-DD` | — | Start of date range (inclusive) |
| `dateTo` | `YYYY-MM-DD` | — | End of date range (inclusive) |
| `search` | string | — | Search within transaction notes |
| `sortBy` | `date` \| `amount` \| `category` \| `createdAt` | `date` | Sort field |
| `sortOrder` | `asc` \| `desc` | `desc` | Sort direction |
| `userId` | UUID | — | **Admin only:** view another user's transactions |

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": "b2c3d4e5-...",
      "userId": "a1b2c3d4-...",
      "amount": "1500.00",
      "type": "INCOME",
      "category": "Salary",
      "date": "2024-01-31T00:00:00.000Z",
      "notes": "January salary",
      "createdAt": "2024-01-31T08:00:00.000Z",
      "updatedAt": "2024-01-31T08:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### GET `/transactions/:id`

Get a single transaction by ID.

**Auth:** Required | **Role:** VIEWER, ANALYST, ADMIN

> Non-admins can only access their own transactions.

**Response `200`:** Single transaction object (same shape as items above).

**Errors:** `403` FORBIDDEN (not owner), `404` NOT_FOUND

---

### POST `/transactions`

Create a new transaction.

**Auth:** Required | **Role:** ADMIN only

> The transaction is automatically assigned to the authenticated admin's user ID.

**Request body:**

```json
{
  "amount": 1500.00,
  "type": "INCOME",
  "category": "Salary",
  "date": "2024-01-31",
  "notes": "January salary payment"
}
```

| Field | Type | Rules |
|---|---|---|
| `amount` | number | Positive, max 2 decimal places |
| `type` | string | `INCOME` or `EXPENSE` |
| `category` | string | 1–100 characters |
| `date` | string | `YYYY-MM-DD` format |
| `notes` | string | Optional, max 500 characters |

**Response `201`:** Created transaction object.

**Errors:** `400` VALIDATION_ERROR, `403` FORBIDDEN

---

### PATCH `/transactions/:id`

Update a transaction. All fields are optional.

**Auth:** Required | **Role:** ADMIN only

**Request body** (all fields optional):

```json
{
  "amount": 1600.00,
  "category": "Freelance",
  "notes": "Updated payment details"
}
```

**Response `200`:** Updated transaction object.

**Errors:** `400` VALIDATION_ERROR, `403` FORBIDDEN, `404` NOT_FOUND

---

### DELETE `/transactions/:id`

Soft-delete a transaction.

**Auth:** Required | **Role:** ADMIN only

**Response `204`:** No content.

**Errors:** `403` FORBIDDEN, `404` NOT_FOUND

---

## Dashboard

All dashboard endpoints require `ANALYST` or `ADMIN` role.  
All accept the following optional query parameters:

| Param | Type | Description |
|---|---|---|
| `dateFrom` | `YYYY-MM-DD` | Start of date range |
| `dateTo` | `YYYY-MM-DD` | End of date range |
| `userId` | UUID | **Admin only:** view another user's data |

---

### GET `/dashboard/summary`

Financial summary totals for the authenticated user.

**Auth:** Required | **Role:** ANALYST, ADMIN

**Response `200`:**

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

---

### GET `/dashboard/category-totals`

Income and expense breakdown grouped by category.

**Auth:** Required | **Role:** ANALYST, ADMIN

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "category": "Salary",
      "income": 18000,
      "expense": 0,
      "net": 18000,
      "count": 3
    },
    {
      "category": "Rent",
      "income": 0,
      "expense": 4500,
      "net": -4500,
      "count": 3
    }
  ]
}
```

Results are sorted by total transaction volume (descending).

---

### GET `/dashboard/trends/monthly`

Monthly income and expense aggregation.

**Auth:** Required | **Role:** ANALYST, ADMIN

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "period": "2024-01",
      "income": 9700,
      "expense": 3770,
      "net": 5930
    },
    {
      "period": "2024-02",
      "income": 8500,
      "expense": 3585,
      "net": 4915
    }
  ]
}
```

`period` format: `YYYY-MM`. Results are ordered chronologically (ascending).

---

### GET `/dashboard/trends/weekly`

Weekly income and expense aggregation.

**Auth:** Required | **Role:** ANALYST, ADMIN

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "weekStart": "2024-01-29",
      "income": 4500,
      "expense": 1200,
      "net": 3300
    }
  ]
}
```

`weekStart` is the Monday of each ISO week (`YYYY-MM-DD`). Results are ordered chronologically (ascending).

---

### GET `/dashboard/recent-activity`

Most recent transactions for the authenticated user.

**Auth:** Required | **Role:** ANALYST, ADMIN

**Query parameters:**

| Param | Type | Default | Description |
|---|---|---|---|
| `limit` | integer | 10 | Number of transactions to return (1–50) |
| `userId` | UUID | — | **Admin only:** view another user's activity |

**Response `200`:**

```json
{
  "success": true,
  "data": [
    {
      "id": "b2c3d4e5-...",
      "amount": "250.00",
      "type": "EXPENSE",
      "category": "Groceries",
      "date": "2024-02-14T00:00:00.000Z",
      "notes": null,
      "createdAt": "2024-02-14T09:30:00.000Z"
    }
  ]
}
```

Results are ordered by `date` descending (most recent first).

---

## Error Responses

All errors follow this structure:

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

`details` is only present for `VALIDATION_ERROR`.

| Code | HTTP Status | Cause |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Invalid request body, query params, or path params |
| `BAD_REQUEST` | 400 | Invalid business operation (e.g., self-role change) |
| `UNAUTHORIZED` | 401 | Missing, invalid, or expired token |
| `FORBIDDEN` | 403 | Authenticated but insufficient role or not resource owner |
| `NOT_FOUND` | 404 | Resource does not exist or has been deleted |
| `CONFLICT` | 409 | Duplicate value on a unique field (e.g., email) |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected server error |

---

## Rate Limiting

| Scope | Limit |
|---|---|
| All routes | 100 requests / minute per IP |
| `POST /auth/login`, `POST /auth/register` | 10 requests / minute per IP |

Configurable via `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, and `AUTH_RATE_LIMIT_MAX` environment variables.

---

## Role Access Matrix

| Endpoint | VIEWER | ANALYST | ADMIN |
|---|:---:|:---:|:---:|
| POST `/auth/*` | ✅ | ✅ | ✅ |
| GET `/users/me` | ✅ | ✅ | ✅ |
| GET `/users` | ❌ | ❌ | ✅ |
| GET `/users/:id` | self only | self only | ✅ |
| PATCH `/users/:id` | self only | self only | ✅ |
| PATCH `/users/:id/role` | ❌ | ❌ | ✅ |
| PATCH `/users/:id/status` | ❌ | ❌ | ✅ |
| DELETE `/users/:id` | ❌ | ❌ | ✅ |
| GET `/transactions` | own only | own only | ✅ |
| GET `/transactions/:id` | own only | own only | ✅ |
| POST `/transactions` | ❌ | ❌ | ✅ |
| PATCH `/transactions/:id` | ❌ | ❌ | ✅ |
| DELETE `/transactions/:id` | ❌ | ❌ | ✅ |
| GET `/dashboard/*` | ❌ | ✅ | ✅ |
