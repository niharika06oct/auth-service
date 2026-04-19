# auth-service

Centralised authentication and authorisation service for CB, built on [Better Auth](https://better-auth.com) and [Hono](https://hono.dev), backed by PostgreSQL.

## Features

- Email + password sign-in
- Phone OTP sign-in via MSG91 (primary method for end-users; Indian numbers only)
- Multi-tenant organisations with role-based access control
- TOTP two-factor authentication
- JWT issuance with JWKS endpoint
- Session management with cookie caching
- DB-backed rate limiting
- OpenAPI docs at `/api/auth/reference`

## Prerequisites

- Node.js 20.6+
- pnpm
- PostgreSQL (the `better_auth` schema will be created automatically on first run)

## Local Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Create your local env file

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in the required values. At minimum for local dev:

| Variable | Notes |
|---|---|
| `BETTER_AUTH_SECRET` | Run `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:4000` |
| `DATABASE_URL` | Your local Postgres connection string — include `?options=-c%20search_path%3Dbetter_auth` |
| `AUTH_SERVICE_API_KEY` | Run `openssl rand -base64 32` |

### 3. Run database migrations

The `better_auth` schema is created automatically on server start. The tables inside it are created by running:

```bash
source .env.local && pnpm run migrate
```

> In production, pass env vars directly instead of sourcing a file, and add `--yes` to skip the interactive prompt:
> ```bash
> DATABASE_URL=... BETTER_AUTH_SECRET=... pnpm run migrate --yes
> ```

### 4. Start the dev server

```bash
pnpm run dev
```

The server loads `.env.local` automatically via `--env-file`.

| Endpoint | URL |
|---|---|
| Auth API | http://localhost:4000/api/auth |
| OpenAPI docs | http://localhost:4000/api/auth/reference |
| Health | http://localhost:4000/health |
| Readiness | http://localhost:4000/ready |

## Creating the First Organisation

Organisation creation is restricted to admin-role users. On first deployment, sign up with a regular account and then promote it to admin directly in the database.

### Step 1 — Create the account

```bash
curl -s -X POST http://localhost:4000/api/auth/sign-up/email \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "yourpassword", "name": "Admin"}'
```

### Step 2 — Promote to admin in the database

```sql
UPDATE better_auth."user"
SET role = 'admin'
WHERE email = 'admin@example.com';
```

### Step 3 — Sign in

```bash
curl -X POST http://localhost:4000/api/auth/sign-in/email \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@example.com", "password": "yourpassword"}' \
  -c cookies.txt
```

Copy the `token` value from the JSON response — you can use it as a Bearer token instead of the cookie.

### Step 4 — Create the organisation

```bash
# Using the session cookie:
curl -X POST http://localhost:4000/api/auth/organization/create \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"name": "Acme Corp", "slug": "acme-corp"}'

# Or using the Bearer token:
curl -X POST http://localhost:4000/api/auth/organization/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token-from-step-3>" \
  -d '{"name": "Acme Corp", "slug": "acme-corp"}'
```

> You can also do all of this interactively through the Swagger UI at http://localhost:4000/api/auth/reference.

## Adding a Phone OTP User to an Organisation

End-users sign in via phone OTP. There are two ways to bind them to an org: automatically on sign-in, or manually after the fact.

### Option A — Auto-bind (recommended)

Auto-bind now defaults to resolving the organisation from the request hostname. If a user verifies their OTP from `acme-corp.example.com`, the service looks for an org whose name or slug is `acme-corp.example.com`, adds the user to it, and sets it as their active org.

```
# Optional: disable auto-bind for specific hosts
SKIP_AUTO_BIND_ORGS=admin.example.com,preview.example.com
```

For hosts that should auto-bind, create the org first using the admin steps above and make sure its name or slug matches the hostname. Use `SKIP_AUTO_BIND_ORGS` only for hosts that should opt out.

### Option B — Manual invite via admin

#### Step 1 — User signs in via phone OTP

**Send OTP** (in dev the code is printed to the server console, not sent via SMS):

```bash
curl -X POST http://localhost:4000/api/auth/phone-number/send-otp \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:4000" \
  -d '{"phoneNumber": "+919876543210"}'
```

Check the dev server console for a line like:

```
[SMS Mock] To: +919876543210
```

The OTP code is **not** printed in the log for security — read it from the `rateLimit` / `verification` table in the DB, or set up a DB query:

```sql
SELECT "value" FROM better_auth."verification" WHERE "identifier" = '+919876543210' ORDER BY "expiresAt" DESC LIMIT 1;
```

**Verify OTP** to get a session token:

```bash
curl -X POST http://localhost:4000/api/auth/phone-number/verify \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:4000" \
  -d '{"phoneNumber": "+919876543210", "code": "<otp-from-db>"}' \
  -c user-cookies.txt
```

Note the `userId` and `token` from the response.

#### Step 2 — Admin adds the user to the org

Using the admin session token from "Creating the First Organisation":

```bash
# First, set the org as active so the invite scope is correct
curl -X POST http://localhost:4000/api/auth/organization/set-active \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{"organizationId": "<org-id>"}'

# Then invite/add the user directly by userId
curl -X POST http://localhost:4000/api/auth/organization/add-member \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{"userId": "<user-id>", "organizationId": "<org-id>", "role": "member"}'
```

## Verifying a Session Token (Internal API)

Other internal services verify a user's session token by calling `/internal/verify`. This endpoint is authenticated with `AUTH_SERVICE_API_KEY`.

```bash
curl -X POST http://localhost:4000/internal/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <AUTH_SERVICE_API_KEY>" \
  -d '{"token": "<user-session-token>"}'
```

**Success response:**

```json
{
  "valid": true,
  "userId": "abc123",
  "orgId": "org456",
  "role": "member"
}
```

**Invalid/expired token response:**

```json
{ "valid": false }
```

`orgId` and `role` are `null` if the user has no active organisation set.

## Available Scripts

| Command | Description |
|---|---|
| `pnpm run dev` | Start dev server with watch mode (loads `.env.local`) |
| `pnpm run build` | Compile TypeScript to `dist/` |
| `pnpm start` | Start compiled server (production) |
| `pnpm run migrate` | Apply Better Auth schema migrations |
| `pnpm test` | Run unit tests |
| `pnpm run test:integration` | Run integration tests (requires Docker for Testcontainers) |
| `pnpm run lint` | Lint with Biome |
| `pnpm run lint:fix` | Lint and auto-fix |

## Environment Variables

See [`.env.example`](.env.example) for the full list with descriptions.
