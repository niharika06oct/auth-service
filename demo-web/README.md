# Auth Demo — TanStack Start + shadcn + motion

A live showcase of the CB Auth Service, built with TanStack Start (React 19), shadcn UI components, Tailwind v4, and the `motion` animation library.

## What it demonstrates

| Method | Route | Notes |
|---|---|---|
| Email + Password | `/login` → Email tab | Sign-up, sign-in, forgot password |
| Phone OTP | `/login` → Phone OTP tab | Indian +91 numbers, 6-digit code, resend countdown |
| Google OAuth | `/login` → Google tab | Per-tenant Google app credentials |
| TOTP 2FA | `/login` → 2FA tab + `/profile` | QR setup, verify, disable, backup codes |
| Dashboard | `/dashboard` | Session info, org memberships, revoke sessions |
| Profile | `/profile` | Name edit, 2FA management, sign-out |

## Requirements

- Node.js 22+
- The auth-service running locally (see `../README.md`)

## Setup

```bash
# Copy environment template
cp .env.example .env

# Edit .env and set your auth-service URL
# VITE_AUTH_URL=http://localhost:4000
# VITE_GOOGLE_ENABLED=true   (set to false if Google OAuth is not configured)

# Install dependencies
npm install

# Start dev server (runs on port 3001)
npm run dev
```

Open [http://localhost:3001](http://localhost:3001).

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_AUTH_URL` | `http://localhost:4000` | Base URL of the running auth-service |
| `VITE_GOOGLE_ENABLED` | `true` | Show or hide the Google OAuth button |

## Google OAuth setup

Per-tenant Google credentials are stored in the auth-service database. Use the internal API to register them:

```bash
curl -X POST http://localhost:4000/internal/oauth-config \
  -H "Authorization: Bearer $AUTH_SERVICE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "orgId": "<your-org-id>",
    "provider": "google",
    "clientId": "<google-client-id>",
    "clientSecret": "<google-client-secret>"
  }'
```

## Project structure

```
src/
├── lib/
│   ├── auth-client.ts     # better-auth client (phoneNumber, twoFactor, organization)
│   └── utils.ts           # cn() helper
├── components/
│   ├── ui/                # shadcn UI primitives
│   └── auth/
│       ├── EmailPasswordForm.tsx
│       ├── PhoneOtpForm.tsx
│       ├── GoogleOAuthButton.tsx
│       └── TwoFactorForm.tsx
├── routes/
│   ├── __root.tsx         # Root layout + nav + animated page transitions
│   ├── index.tsx          # Public landing page
│   ├── login.tsx          # Auth hub — animated tabs
│   ├── dashboard.tsx      # Protected — session + org info
│   └── profile.tsx        # Protected — 2FA management
└── styles/
    └── globals.css        # Tailwind v4 + CSS custom properties
```


Shadcn preset - --preset b2BoX602c