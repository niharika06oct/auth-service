# Auth Service — Design Document

## Overview

A standalone, multi-tenant authentication server built on [Better Auth](https://better-auth.com). It runs as an independent HTTP service and is called by other internal services (admin-web, backend, crawler, etc.) for all authentication and authorization needs. All state is stored in PostgreSQL.

---

## Goals

- Single source of truth for identity across all internal services
- Multi-tenancy via organizations (each tenant = one org)
- Stateless token validation so internal services can verify sessions without round-tripping to this service on every request
- Internal service-to-service auth via API keys
- Deployable as a Kubernetes pod alongside existing services

---

## Non-Goals

- Not a general-purpose OAuth2 / OIDC provider for external third parties (can be added later via `oidcProvider` plugin)
- Not responsible for authorization beyond RBAC at the org/role level — domain-level permissions live in each consuming service

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Internal Network (K8s)              │
│                                                      │
│  ┌─────────────┐    ┌─────────────┐    ┌──────────┐  │
│  │  admin-web  │    │   backend   │    │ crawler  │  │
│  │ (TanStack)  │    │   (Rust)    │    │          │  │
│  └──────┬──────┘    └──────┬──────┘    └────┬─────┘  │
│         │                 │                 │        │
│         └─────────────────┴─────────────────┘        │
│                           │                          │
│                    HTTP / JWT verify                  │
│                           │                          │
│              ┌────────────▼────────────┐             │
│              │       auth-service      │             │
│              │   (Hono + Better Auth)  │             │
│              └────────────┬────────────┘             │
│                           │                          │
│              ┌────────────▼────────────┐             │
│              │        PostgreSQL        │             │
│              │   (shared cluster DB)   │             │
│              └─────────────────────────┘             │
└──────────────────────────────────────────────────────┘
```

Internal services have two ways to interact with the auth service:

1. **Browser-originated requests** — The browser holds a session cookie. Internal services proxy or redirect auth endpoints to `auth-service`. Session validation happens via a lightweight HTTP call or JWT verification.
2. **Service-to-service requests** — Services authenticate with API keys issued by the `apiKey` plugin. No browser is involved.

---

## Technology Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | Node.js 22 (LTS) | Consistent with the rest of the TS monorepo |
| Framework | [Hono](https://hono.dev) | Lightweight, fast, edge-compatible, great TS support |
| Auth library | [Better Auth](https://better-auth.com) | Batteries-included, plugin ecosystem, PostgreSQL native |
| Database adapter | `pg` (node-postgres) pool | Direct driver — no ORM overhead for the auth service |
| Schema migrations | `@better-auth/cli migrate` | Handles Better Auth tables + plugin tables |
| Package manager | pnpm (workspace) | Consistent with monorepo |

---

## Better Auth Configuration

### Core Plugins

| Plugin | Purpose |
|--------|---------|
| `organization` | Multi-tenancy — each tenant is an org with members, roles, invitations, teams |
| `apiKey` | Service-to-service authentication and machine-issued tokens |
| `bearer` | Accept `Authorization: Bearer <token>` alongside cookies |
| `jwt` | Issue signed JWTs so consuming services can verify sessions **locally** without calling auth-service |
| `admin` | Super-admin panel for managing users across all orgs |
| `phoneNumber` | Phone + OTP login — users sign in/up via SMS verification code |
| `twoFactor` | TOTP/OTP 2FA for sensitive accounts |
| `openAPI` | Auto-generated OpenAPI docs at `/api/auth/reference` |

### Auth Methods

- **Phone + OTP** (primary — all users sign up and log in via SMS OTP; email is not required at registration)
- **Email + password** (secondary — admin/super-admin accounts only)
- **Magic link** (optional, email-based fallback)
- **OAuth** (Google, GitHub — optional, enable per deployment via env vars)

Phone numbers are stored in **E.164 format** (`+91XXXXXXXXXX`). Only 10-digit Indian mobile numbers starting with 6–9 are accepted. The `phoneNumber` plugin is configured with a 6-digit OTP and 10-minute expiry:

```ts
phoneNumber({
  sendOTP: async ({ phoneNumber, code }) => {
    await smsSend(phoneNumber, code);
  },
  otpLength: 6,
  expiresIn: 600, // 10 minutes
})
```

### Session Strategy

The auth service runs as an internal service (e.g., `auth-service.internal:4000` inside K8s). Each tenant has its own TLD (`tenant1.com`, `tenant2.com`). Tenants **reverse-proxy** auth routes so the browser always sees auth as same-origin.

#### Reverse-proxy pattern

Each tenant's web server (Nginx, Caddy, K8s Ingress, etc.) proxy-passes `/api/auth/*` to the shared auth service:

```
┌─────────────────────────────┐     ┌─────────────────────────────┐
│  Browser on tenant1.com     │     │  Browser on tenant2.com     │
│  POST tenant1.com/api/auth/ │     │  POST tenant2.com/api/auth/ │
└────────────┬────────────────┘     └────────────┬────────────────┘
             │                                   │
     ┌───────▼───────┐                   ┌───────▼───────┐
     │  tenant1.com  │                   │  tenant2.com  │
     │  Nginx/Ingress│                   │  Nginx/Ingress│
     └───────┬───────┘                   └───────┬───────┘
             │  proxy_pass /api/auth/*           │  proxy_pass /api/auth/*
             └───────────────┬───────────────────┘
                             │
                  ┌──────────▼──────────┐
                  │    auth-service     │
                  │  (internal:4000)    │
                  └─────────────────────┘
```

Each tenant gets its own Ingress resource. The nginx-ingress controller handles the proxy headers (`X-Forwarded-Host`, `X-Forwarded-Proto`) automatically.

```yaml
# k8s/tenants/tenant1-ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: tenant1-ingress
  namespace: app
  annotations:
    nginx.ingress.kubernetes.io/use-regex: "true"
spec:
  ingressClassName: nginx
  rules:
    - host: tenant1.com
      http:
        paths:
          # Auth routes → shared auth-service
          - path: /api/auth(/|$)(.*)
            pathType: ImplementationSpecific
            backend:
              service:
                name: auth-service
                port:
                  number: 4000
          # Everything else → tenant's own app
          - path: /
            pathType: Prefix
            backend:
              service:
                name: tenant1-app
                port:
                  number: 3000
```

For each new tenant, copy the Ingress manifest and replace the host and app backend service name. TLS termination is handled at the layer above this service.

From the browser's perspective, `/api/auth/*` is **same-origin** — cookies are set on `tenant1.com` by the response that arrives through the proxy. No cross-domain issues, no Safari ITP problems.

#### Better Auth dynamic base URL

Better Auth resolves the base URL per-request from the `X-Forwarded-Host` header. This means cookies, redirects, and JWT `iss`/`aud` claims are all scoped to the correct tenant origin automatically:

```
baseURL: {
  allowedHosts: [
    "tenant1.com",
    "tenant2.com",
    "*.preview.company.com",  // wildcard for preview deployments
  ],
  protocol: "https",
},
advanced: {
  useSecureCookies: true,
},
```

`allowedHosts` also auto-populates `trustedOrigins`, so CSRF checks pass for all listed domains.

#### What this gives us

- **First-party cookies** — session cookie is set on the tenant's own domain, no cross-origin sharing needed
- **Per-tenant isolation** — a cookie set on `tenant1.com` is never sent to `tenant2.com`
- **No CORS** — the browser sees `/api/auth` as same-origin, so no preflight requests
- **Safari-safe** — no third-party cookie restrictions apply

#### API / service-to-service clients

```
API clients  →  Bearer token (apiKey or JWT issued by jwt plugin)
```

- `session.cookieCache` strategy set to `jwt`: on every successful session validation, Better Auth issues a short-lived signed JWT and sets it as an additional cookie alongside the session cookie. On the next request, internal services (and Better Auth itself) can verify this JWT locally using the public key — no DB round-trip. When the JWT cookie expires (default 5 min), the next `GET /api/auth/session` falls through to the DB, re-validates the session row, and issues a fresh JWT cookie. This keeps DB load low while still supporting revocation (a deleted session row will surface on the next DB fallthrough).

### Multi-Tenancy (Organization Plugin)

Each **tenant** maps to one Better Auth **organization**. The auth service owns identity and org membership only — no billing or feature gating here.

- Users sign up globally (shared user table), then are added to one or more orgs
- Default roles: `owner`, `admin`, `member`
- Custom roles per org via `dynamicAccessControl`

```
organization({
  allowUserToCreateOrganization: false,  // Orgs are created by super-admins
  invitationExpiresIn: 60 * 60 * 24 * 7,  // 7 days
  teams: { enabled: true },
  dynamicAccessControl: { enabled: true },
})
```

---

## API Surface

Better Auth auto-generates all auth endpoints under the configured base path. The auth service exposes:

### Auth Endpoints (auto-generated by Better Auth)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/sign-up/email` | Register a new user with email + password (admin accounts) |
| POST | `/api/auth/sign-in/email` | Sign in with email + password |
| POST | `/api/auth/sign-out` | Invalidate the current session |
| GET  | `/api/auth/session` | Return the current session and user; refreshes JWT cookie cache if stale |
| POST | `/api/auth/forget-password` | Send a password reset link to the user's email |
| POST | `/api/auth/reset-password` | Complete password reset using the token from the email link |
| POST | `/api/auth/phone-number/send-otp` | Send a 6-digit OTP to the given phone number |
| POST | `/api/auth/phone-number/verify` | Verify the OTP and create a session |
| POST | `/api/auth/organization/create` | Create a new organization (super-admin only) |
| POST | `/api/auth/organization/invite-member` | Send an invitation email to add a user to an org |
| POST | `/api/auth/organization/accept-invitation` | Accept a pending org invitation |
| GET  | `/api/auth/organization/list` | List orgs the current user belongs to |
| POST | `/api/auth/api-key/create` | Issue a new API key for service-to-service auth |
| POST | `/api/auth/api-key/revoke` | Revoke an existing API key |
| GET  | `/api/auth/reference` | Auto-generated OpenAPI docs (`openAPI` plugin) |
| GET  | `/api/auth/ok` | Better Auth built-in health check |

### Custom Endpoints (Hono routes, auth-service specific)

| Method | Path | Description |
|--------|------|-------------|
| GET  | `/health` | Liveness probe (K8s) |
| GET  | `/ready` | Readiness probe — checks DB connectivity |
| POST | `/internal/verify` | Validate a session token or API key; returns `{ valid, userId, orgId, role }`. Only reachable within the cluster. Used by: backend (Rust), crawler |

The `/internal/*` prefix is behind network policy — only reachable from within the cluster.

### Flow: Phone OTP Login

```mermaid
sequenceDiagram
    actor User
    participant App as Tenant App (browser)
    participant Ingress as Nginx Ingress
    participant Auth as auth-service
    participant DB as PostgreSQL
    participant SMS as SMS Provider (MSG91)

    User->>App: Enter phone number
    App->>Ingress: POST /api/auth/phone-number/send-otp
    Ingress->>Auth: proxy_pass (X-Forwarded-Host: tenant1.com)
    Auth->>DB: Check rate limit (≤3 sends / 15 min)
    Auth->>SMS: Send 6-digit OTP via API
    SMS-->>User: SMS delivered
    Auth-->>App: 200 OK

    User->>App: Enter OTP
    App->>Ingress: POST /api/auth/phone-number/verify
    Ingress->>Auth: proxy_pass
    Auth->>DB: Validate OTP (not expired, not used)
    Auth->>DB: Create session row
    Auth-->>App: 200 OK + Set-Cookie: session + JWT cache cookie
    App-->>User: Logged in
```

### Flow: Service-to-Service API Key Auth

```mermaid
sequenceDiagram
    participant Svc as Internal Service (e.g. backend/crawler)
    participant Auth as auth-service
    participant DB as PostgreSQL

    Note over Svc,Auth: One-time setup — done by super-admin
    Svc->>Auth: POST /api/auth/api-key/create (admin session)
    Auth->>DB: Store hashed API key
    Auth-->>Svc: Return plaintext key (shown once)

    Note over Svc,Auth: Per-request auth
    Svc->>Auth: POST /internal/verify\nAuthorization: Bearer <service-api-key>\nBody: { token: "<user-session-token>" }
    Auth->>DB: Verify API key hash
    Auth->>DB: Look up session / validate JWT
    Auth-->>Svc: 200 { valid, userId, orgId, role }
    Svc->>Svc: Proceed with request using claims
```

---

## Database Schema

Better Auth manages its own tables. Running `npx @better-auth/cli@latest migrate` creates:

| Table | Contents |
|-------|---------|
| `user` | Global user accounts |
| `session` | Active sessions |
| `account` | Linked OAuth accounts per user |
| `verification` | Email verification & password reset tokens |
| `organization` | Tenant orgs |
| `member` | User ↔ org memberships with role |
| `invitation` | Pending invitations |
| `team` | Sub-groups within an org |
| `team_member` | User ↔ team membership |
| `api_key` | Issued API keys (hashed) |
| `two_factor` | TOTP secrets per user |
| `jwks` | JSON Web Key Sets for JWT signing/verification |

All tables live in a dedicated `better_auth` PostgreSQL schema to avoid naming collisions with the `backend` service.

---

## Inter-Service Session Verification

Consuming services (especially the Rust backend) need to verify that an incoming request is authenticated. Two patterns:

### Pattern A — JWT local verification

The `jwt` plugin issues a short-lived signed JWT alongside the session cookie. Internal services hold the **public key** (distributed via env var or secret mount) and verify the JWT signature locally — zero network calls.

```
admin-web browser  →  sends cookie with request
backend (Rust)     →  extracts JWT from cookie / Authorization header
                   →  verifies signature with public key (no HTTP call)
                   →  reads userId, orgId, role from JWT claims
```

> **Not used in the initial cut.** Pattern A adds operational complexity (public key distribution, key rotation). All services will use Pattern B initially; Pattern A can be adopted later for high-traffic paths where the extra HTTP call becomes a bottleneck.

### Pattern B — `/internal/verify` HTTP call *(in use)*

All internal services POST the raw session token to the auth service for validation:

```
POST /internal/verify
Authorization: Bearer <service-api-key>
Body: { "token": "<session-token-or-jwt>" }

→ 200 { "valid": true, "userId": "...", "orgId": "...", "role": "member" }
→ 401 { "valid": false }
```

### Usage in Loco.rs backend

Loco is Axum-based — role guards are custom extractors that implement `FromRequestParts`.

#### Claims & role types

```rust
// src/auth/claims.rs

#[derive(Debug, Clone, Deserialize)]
pub struct AuthClaims {
    pub sub: String,       // user ID
    pub org_id: String,
    pub role: Role,
    pub exp: u64,
}

#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    User,
    Admin,
    Service,
}
```

#### Extractor

Uses Pattern B — calls `/internal/verify` on auth-service for every request. No local key needed.

```rust
// src/auth/extractor.rs

use axum::{extract::FromRequestParts, http::request::Parts};
use loco_rs::prelude::*;

pub struct AuthSession {
    pub claims: AuthClaims,
}

#[async_trait]
impl FromRequestParts<AppContext> for AuthSession {
    type Rejection = Error;

    async fn from_request_parts(
        parts: &mut Parts,
        ctx: &AppContext,
    ) -> Result<Self, Self::Rejection> {
        let token = parts
            .headers
            .get("authorization")
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .ok_or_else(|| Error::Unauthorized("missing token".into()))?;

        let claims = ctx
            .auth_client
            .verify(token)  // POST /internal/verify with service API key
            .await
            .map_err(|_| Error::Unauthorized("invalid token".into()))?;

        Ok(Self { claims })
    }
}

impl AuthSession {
    pub fn require_any_role(&self, allowed: &[Role]) -> Result<(), Error> {
        if allowed.contains(&self.claims.role) {
            Ok(())
        } else {
            Err(Error::Unauthorized("insufficient role".into()))
        }
    }
}
```

#### Endpoint usage

```rust
// src/controllers/projects.rs

/// Anyone with user, admin, or service role can list projects.
async fn list(
    auth: AuthSession,
    State(ctx): State<AppContext>,
) -> Result<Response> {
    auth.require_any_role(&[Role::User, Role::Admin, Role::Service])?;

    let projects = Project::find_by_org(&ctx.db, &auth.claims.org_id).await?;
    format::json(projects)
}

/// Only admins can delete.
async fn delete(
    auth: AuthSession,
    Path(id): Path<String>,
    State(ctx): State<AppContext>,
) -> Result<Response> {
    auth.require_any_role(&[Role::Admin])?;

    Project::delete_by_id(&ctx.db, &id).await?;
    format::empty()
}
```

#### Route registration

```rust
// src/app.rs — routes

pub fn routes() -> Routes {
    Routes::new()
        .prefix("api/projects")
        .add("/", get(list))
        .add("/:id", delete(delete))
}
```

---

## Session Refresh Mechanism

Better Auth uses a **sliding session** model — there is no separate refresh token.

### How it works

```
                     expiresIn (default 7 days)
├────────────────────────────────────────────────────────────┤
│                                                            │
│  updateAge (default 1 day)                                 │
│  ├───────────────────┤                                     │
│  ↑                   ↑                                     │
│  session created     first request after updateAge elapses │
│                      → session.expiresAt pushed forward    │
```

1. **Session creation** — On sign-in, a session row is created in the DB with `expiresAt = now + expiresIn` (7 days default). A session token is stored in an `HttpOnly` cookie.

2. **Cookie cache (JWT)** — With `cookieCache.strategy: "jwt"`, a signed JWT is also set as a cookie. This JWT mirrors the session data and has its own `maxAge` (e.g., 5 minutes). Internal services verify this JWT locally using the public key — no DB call.

3. **Cache refresh** — When the JWT cookie expires (its `maxAge` elapses), the next `GET /api/auth/session` call falls through to the DB, re-validates the session, and issues a fresh JWT cookie. This is transparent to the client.

4. **Session sliding** — When a session is accessed and more than `updateAge` (1 day default) has passed since the last update, the server extends `expiresAt` by another `expiresIn` window. This keeps active sessions alive indefinitely.

5. **Absolute expiry** — If the user is inactive for longer than `expiresIn`, the session expires and they must re-authenticate.

### Key config knobs

| Option | Default | Effect |
|--------|---------|--------|
| `session.expiresIn` | 7 days | Total session lifetime before expiry |
| `session.updateAge` | 1 day | Minimum interval between expiry extensions |
| `session.cookieCache.maxAge` | 5 min | How long the JWT cookie cache is valid before a DB round-trip |

There is **no refresh token rotation** — the session token itself is long-lived in the DB, and the JWT cookie is a short-lived read cache on top of it. Revocation happens by deleting the session row.

---

## Security

- `BETTER_AUTH_SECRET` ≥ 32 chars, rotated via K8s secret
- `advanced.useSecureCookies: true` in production
- `trustedOrigins` set to known internal origins only
- Rate limiting enabled (`rateLimit.storage: "database"`)
- `/api/auth/phone-number/send-otp` has a tighter rate limit than other endpoints — max 3 OTP sends per phone number per 15 minutes (cost control + abuse prevention)
- All `/internal/*` routes protected by service API key in `Authorization: Bearer` header
- Network policy restricts `/internal/*` to cluster-internal traffic only
- CSRF protection enabled (default, do not disable)
- Session cookie: `HttpOnly`, `Secure`, `SameSite=Strict`

---

## Environment Variables

```env
# Better Auth
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://auth.internal.example.com

# Database
DATABASE_URL=postgresql://auth_user:password@postgres:5432/auth_db

# Optional: OAuth providers (enable per deployment)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=

# SMS provider (MSG91 recommended for India — has native DLT support)
MSG91_API_KEY=
MSG91_SENDER_ID=        # 6-char DLT-registered Sender ID (e.g. CBAUTH)
MSG91_TEMPLATE_ID=      # DLT-registered OTP template ID

# Optional: Email (for verification + password reset)
RESEND_API_KEY=

# Internal
AUTH_SERVICE_API_KEY=<key used by other services to call /internal/*>
```

---

## Project Structure

```
apps/auth-service/
├── src/
│   ├── index.ts          # Hono app entry point, mounts Better Auth handler
│   ├── auth.ts           # Better Auth instance with all plugins configured
│   ├── db.ts             # pg.Pool setup
│   ├── routes/
│   │   └── internal.ts   # /internal/verify and other cluster-internal endpoints
│   ├── lib/
│   │   ├── env.ts        # Type-safe env var access
│   │   └── email.ts      # Email sender (Resend or console mock)
│   └── types.ts          # Exported types (Session, User, etc.)
├── DESIGN.md
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## Dockerfile

```dockerfile
FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
EXPOSE 4000
CMD ["node", "dist/index.js"]
```

---

## Kubernetes Deployment

```yaml
# k8s/prod/auth-service/deployment.yaml (to be created)
resources:
  requests: { cpu: 100m, memory: 128Mi }
  limits:   { cpu: 500m, memory: 256Mi }

livenessProbe:  GET /health
readinessProbe: GET /ready

# NetworkPolicy: only allow /internal/* from within cluster namespace
```

---

## Testing Strategy

### Unit Tests

Run with `vitest`. Test pure logic in isolation — no DB, no HTTP.

| What | Examples |
|------|---------|
| JWT claim construction | Correct `sub`, `org_id`, `role`, `exp` in issued tokens |
| OTP generation | Code length, charset, expiry |
| Role/permission checks | `require_any_role` accept/reject logic |
| Input validation | Malformed email, phone number normalization, password strength |
| Hook logic | `afterCreate` side-effects called with expected args (mocked) |

### Integration Tests

Run with `vitest` + a real PostgreSQL instance (Testcontainers or a dedicated test DB). Start the full Better Auth instance against the DB.

| What | How |
|------|-----|
| Phone OTP sign-up / sign-in | `send-otp` → intercept code via mock SMS provider → `verify` → assert session created |
| OTP expiry | Send OTP → attempt verify after 10 min → assert rejected |
| OTP reuse prevention | Verify successfully → reuse same code → assert rejected |
| OTP resend rate limit | Send OTP 4× within 15 min → assert 429 on 4th |
| Invalid phone format | Submit non-E.164 / non-Indian number → assert 400 |
| Session lifecycle | Sign in → `GET /api/auth/session` (valid) → sign out → `GET /api/auth/session` (401) |
| Organization CRUD | Create org → invite member → accept invitation → list members → verify roles |
| API key flow | Create API key → call endpoint with `Authorization: Bearer <key>` → revoke → assert 401 |
| `/internal/verify` | Sign in → extract token → `POST /internal/verify` with service API key → assert valid response with correct userId/orgId/role |
| Email sign-in (admin) | `POST /api/auth/sign-in/email` with admin credentials → assert session |
| Password reset | Trigger `POST /api/auth/forget-password` → intercept email via mock → `POST /api/auth/reset-password` with token → sign in with new password |

### CI Pipeline

```
┌─────────┐     ┌──────────────┐     ┌───────────────────┐
│  lint    │────▶│  unit tests  │────▶│  integration tests│
│  (biome) │     │  (vitest)    │     │  (vitest +        │
│          │     │              │     │   testcontainers)  │
└─────────┘     └──────────────┘     └───────────────────┘
```

- Run on every push
- **Test DB**: spun up per run via Testcontainers (no shared state between runs)
- **SMS/Email providers**: mocked — `sendOTP` and `sendResetPassword` write to an in-memory array that tests can inspect