# API Documentation

REST API reference for SarojAstra AI backend.

## Authentication

All conversation endpoints require authentication via HTTP-only JWT cookie.

Obtain a session via `POST /api/v1/auth/register` or `POST /api/v1/auth/login`.

## Auth Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/auth/register` | No | Register new user |
| POST | `/api/v1/auth/login` | No | Login with email/password |
| GET | `/api/v1/auth/me` | Yes | Current user profile |
| POST | `/api/v1/auth/logout` | No | Clear session cookie |
| POST | `/api/v1/auth/forgot-password` | No | Password reset request |
| GET | `/api/v1/auth/google/login` | No | Start Google OAuth |
| GET | `/api/v1/auth/google/callback` | No | Google OAuth callback |

### Register

```json
POST /api/v1/auth/register
{
  "name": "Alice",
  "email": "alice@example.com",
  "password": "securepass1"
}
```

### Login

```json
POST /api/v1/auth/login
{
  "email": "alice@example.com",
  "password": "securepass1"
}
```

## Conversation Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/conversations` | Create conversation |
| GET | `/api/v1/conversations` | List user's conversations |
| GET | `/api/v1/conversations/{id}` | Get conversation |
| PATCH | `/api/v1/conversations/{id}` | Rename conversation |
| DELETE | `/api/v1/conversations/{id}` | Delete conversation |
| GET | `/api/v1/conversations/{id}/messages` | List messages |
| POST | `/api/v1/conversations/{id}/messages` | Send message |

### Send Message Response

When the AI engine is not connected (Phase 3):

```json
{
  "user_message": { "id": 1, "role": "user", "content": "Hello", ... },
  "assistant_message": null,
  "ai_status": "not_connected",
  "ai_message": "AI engine is not connected yet. Your message has been saved."
}
```

## Error Behavior

| Status | Meaning |
|--------|---------|
| 401 | Not authenticated |
| 403 | Account inactive |
| 404 | Resource not found (or not owned by user) |
| 409 | Duplicate email |
| 422 | Validation error |
| 503 | Google OAuth not configured |

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/health` | Service health check |
