# Authentication Documentation

## Architecture

```
Frontend (React)
    ↓ credentials: include (HTTP-only cookie)
FastAPI Authentication API
    ↓
SQLAlchemy
    ↓
SQLite (development) / PostgreSQL (production)
    ↓
User records
    ↓
JWT (stored in HTTP-only cookie)
```

## JWT / Session Strategy

- Access tokens are JWTs signed with `JWT_SECRET_KEY` (falls back to `SECRET_KEY`).
- Tokens are stored in an **HTTP-only cookie** (`sarojastra_access_token`), not localStorage.
- Frontend API calls use `credentials: 'include'` so cookies are sent automatically.
- Logout clears the cookie client-side via `POST /api/v1/auth/logout`.

**Tradeoff:** Cross-origin cookie auth requires CORS `allow_credentials=True` and explicit allowed origins (no wildcard).

## Registration Flow

1. User submits name, email, password on `/register`
2. `POST /api/v1/auth/register` validates input and hashes password (bcrypt)
3. User record created in database
4. JWT cookie set; user redirected to `/app`

## Login Flow

1. User submits email + password on `/login`
2. `POST /api/v1/auth/login` verifies credentials
3. JWT cookie set; user enters workspace

## Google OAuth Flow

1. User clicks "Continue with Google"
2. Browser navigates to `GET /api/v1/auth/google/login`
3. Google authorization → callback to `GET /api/v1/auth/google/callback`
4. Backend creates/finds user, sets JWT cookie, redirects to `/auth/callback?status=success`
5. Frontend calls `GET /api/v1/auth/me` to load user profile

**Requires configuration:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`

### Google Cloud Console Setup

1. Create OAuth 2.0 Client ID (Web application)
2. Authorized redirect URI: `http://localhost:8000/api/v1/auth/google/callback`
3. Copy Client ID and Secret into `.env`

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | SQLAlchemy connection string |
| `JWT_SECRET_KEY` | JWT signing secret |
| `JWT_ALGORITHM` | Default: HS256 |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth secret |
| `GOOGLE_REDIRECT_URI` | OAuth callback URL |
| `FRONTEND_URL` | Frontend base for redirects |
| `CORS_ORIGINS` | Allowed frontend origins |
| `SMTP_*` / `EMAIL_FROM` | Password reset email (future) |

## Security Considerations

- Passwords hashed with bcrypt; never stored in plain text
- JWT payload contains only user ID (`sub`)
- Inactive users rejected at login and on protected routes
- No password or token logging
- Safe error messages (no stack traces to client)

## Local Setup

```bash
cd backend
cp .env.example .env
# Set JWT_SECRET_KEY to a random string
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Production Considerations

- Use PostgreSQL (`DATABASE_URL=postgresql://...`)
- Set strong `JWT_SECRET_KEY` and `SECRET_KEY`
- Enable `secure=True` on cookies (automatic when `APP_ENV=production`)
- Configure Google OAuth with production redirect URIs
- Configure SMTP for password reset delivery
