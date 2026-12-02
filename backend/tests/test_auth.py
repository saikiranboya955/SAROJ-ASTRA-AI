from datetime import UTC, datetime, timedelta

from starlette.responses import RedirectResponse

import app.authentication.router as auth_router
from app.authentication.email import EmailService
from app.authentication.service import auth_service
from app.core.config import Settings
from app.models import User
from app.models.password_reset import PasswordResetToken


def test_register_success(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "securepass1"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == "alice@example.com"
    assert "password" not in data["user"]


def test_register_duplicate_email(client):
    payload = {"name": "Alice", "email": "alice@example.com", "password": "securepass1"}
    client.post("/api/v1/auth/register", json=payload)
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 409


def test_register_invalid_email(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "Alice", "email": "not-an-email", "password": "securepass1"},
    )
    assert response.status_code == 422


def test_register_weak_password(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "short"},
    )
    assert response.status_code == 422


def test_login_success(client):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "securepass1"},
    )
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "bob@example.com", "password": "securepass1"},
    )
    assert response.status_code == 200
    assert response.json()["user"]["email"] == "bob@example.com"


def test_login_wrong_password(client):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Bob", "email": "bob@example.com", "password": "securepass1"},
    )
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "bob@example.com", "password": "wrongpassword"},
    )
    assert response.status_code == 401


def test_login_nonexistent_user(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "missing@example.com", "password": "securepass1"},
    )
    assert response.status_code == 401


def test_me_authenticated(client):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Carol", "email": "carol@example.com", "password": "securepass1", "confirm_password": "securepass1"},
    )
    client.post(
        "/api/v1/auth/login",
        json={"email": "carol@example.com", "password": "securepass1"},
    )
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert response.json()["email"] == "carol@example.com"


def test_me_unauthenticated(client):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_logout(client):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Dan", "email": "dan@example.com", "password": "securepass1"},
    )
    logout = client.post("/api/v1/auth/logout")
    assert logout.status_code == 200
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 401


def test_inactive_user(client, db_session):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Eve", "email": "eve@example.com", "password": "securepass1"},
    )
    user = db_session.query(User).filter(User.email == "eve@example.com").first()
    user.is_active = False
    db_session.commit()

    client.post("/api/v1/auth/logout")
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "eve@example.com", "password": "securepass1"},
    )
    assert response.status_code == 403


def test_google_login_not_configured(client):
    response = client.get("/api/v1/auth/google/login", follow_redirects=False)
    assert response.status_code == 503


class CapturingEmailService:
    def __init__(self):
        self.deliveries: list[tuple[str, str]] = []

    def send_password_reset_email(self, *, recipient: str, raw_token: str) -> None:
        self.deliveries.append((recipient, raw_token))


def _configured_email_settings() -> Settings:
    return Settings(
        smtp_host="smtp.test",
        smtp_port=587,
        smtp_user="smtp-user",
        smtp_password="smtp-password",
        email_from="no-reply@sarojastra.test",
        frontend_url="http://frontend.test",
    )


def test_password_reset_is_hashed_expires_and_can_only_be_used_once(client, db_session, monkeypatch):
    email_service = CapturingEmailService()
    monkeypatch.setattr(auth_router, "settings", _configured_email_settings())
    monkeypatch.setattr(auth_router, "email_service", email_service)

    old_password = "initial-password"
    new_password = "new-secure-password"
    client.post(
        "/api/v1/auth/register",
        json={"name": "Reset User", "email": "reset@example.com", "password": old_password},
    )

    forgot = client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"})
    assert forgot.status_code == 202
    assert "token" not in forgot.json()
    assert email_service.deliveries[0][0] == "reset@example.com"
    raw_token = email_service.deliveries[0][1]

    stored_token = db_session.query(PasswordResetToken).one()
    assert stored_token.token_hash != raw_token
    assert stored_token.expires_at > datetime.now(UTC).replace(tzinfo=None)
    assert stored_token.used_at is None

    reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": new_password},
    )
    assert reset.status_code == 200
    assert stored_token.used_at is not None

    reused = client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": "another-password"},
    )
    assert reused.status_code == 400

    client.post("/api/v1/auth/logout")
    old_login = client.post("/api/v1/auth/login", json={"email": "reset@example.com", "password": old_password})
    new_login = client.post("/api/v1/auth/login", json={"email": "reset@example.com", "password": new_password})
    assert old_login.status_code == 401
    assert new_login.status_code == 200


def test_new_reset_request_invalidates_the_previous_link(client, monkeypatch):
    email_service = CapturingEmailService()
    monkeypatch.setattr(auth_router, "settings", _configured_email_settings())
    monkeypatch.setattr(auth_router, "email_service", email_service)
    client.post(
        "/api/v1/auth/register",
        json={"name": "Reset User", "email": "reset@example.com", "password": "initial-password"},
    )

    assert client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"}).status_code == 202
    first_token = email_service.deliveries[-1][1]
    assert client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"}).status_code == 202
    second_token = email_service.deliveries[-1][1]

    assert client.post(
        "/api/v1/auth/reset-password",
        json={"token": first_token, "new_password": "new-secure-password"},
    ).status_code == 400
    assert client.post(
        "/api/v1/auth/reset-password",
        json={"token": second_token, "new_password": "new-secure-password"},
    ).status_code == 200


def test_expired_password_reset_token_is_rejected(client, db_session):
    client.post(
        "/api/v1/auth/register",
        json={"name": "Reset User", "email": "reset@example.com", "password": "initial-password"},
    )
    user = db_session.query(User).filter(User.email == "reset@example.com").one()
    raw_token = auth_service.create_password_reset_token(db_session, user=user)
    stored_token = db_session.query(PasswordResetToken).one()
    stored_token.expires_at = datetime.now(UTC).replace(tzinfo=None) - timedelta(seconds=1)
    db_session.commit()

    response = client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": "new-secure-password"},
    )
    assert response.status_code == 400


def test_forgot_password_does_not_reveal_unknown_email_addresses(client, monkeypatch):
    email_service = CapturingEmailService()
    monkeypatch.setattr(auth_router, "settings", _configured_email_settings())
    monkeypatch.setattr(auth_router, "email_service", email_service)

    response = client.post("/api/v1/auth/forgot-password", json={"email": "missing@example.com"})
    assert response.status_code == 202
    assert response.json() == {"message": "If an account exists for that email, a password reset link has been sent."}
    assert email_service.deliveries == []


def test_password_reset_email_service_builds_an_smtp_message_with_the_reset_link(monkeypatch):
    sent: dict[str, object] = {}

    class FakeSMTP:
        def __init__(self, *, host, port, timeout):
            sent["host"] = host
            sent["port"] = port
            sent["timeout"] = timeout

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, traceback):
            return False

        def ehlo(self):
            sent["ehlo"] = int(sent.get("ehlo", 0)) + 1

        def starttls(self):
            sent["tls"] = True

        def login(self, username, password):
            sent["login"] = (username, password)

        def send_message(self, message):
            sent["message"] = message

    monkeypatch.setattr("app.authentication.email.smtplib.SMTP", FakeSMTP)
    service = EmailService(_configured_email_settings())
    service.send_password_reset_email(recipient="reset@example.com", raw_token="secure-reset-token")

    message = sent["message"]
    assert sent["host"] == "smtp.test"
    assert sent["port"] == 587
    assert sent["tls"] is True
    assert "http://frontend.test/reset-password?token=secure-reset-token" in message.get_body(
        preferencelist=("plain",)
    ).get_content()


class FakeGoogleClient:
    def __init__(self):
        self.redirect_uri: str | None = None

    async def authorize_redirect(self, request, redirect_uri: str):
        self.redirect_uri = redirect_uri
        return RedirectResponse("https://accounts.google.com/o/oauth2/v2/auth")

    async def authorize_access_token(self, request):
        return {
            "userinfo": {
                "sub": "google-user-123",
                "email": "google.user@example.com",
                "name": "Google User",
                "email_verified": True,
            }
        }


class FakeOAuth:
    def __init__(self):
        self.google = FakeGoogleClient()


def test_google_callback_creates_a_jwt_cookie_and_authenticated_user(client, db_session, monkeypatch):
    fake_oauth = FakeOAuth()
    oauth_settings = Settings(
        google_client_id="test-client-id",
        google_client_secret="test-client-secret",
        google_redirect_uri="http://localhost:8000/api/v1/auth/google/callback",
        frontend_url="http://frontend.test",
    )
    monkeypatch.setattr(auth_router, "settings", oauth_settings)
    monkeypatch.setattr(auth_router, "oauth", fake_oauth)

    login = client.get("/api/v1/auth/google/login", follow_redirects=False)
    assert login.status_code in (302, 307)
    assert login.headers["location"].startswith("https://accounts.google.com/")
    assert fake_oauth.google.redirect_uri == oauth_settings.google_redirect_uri

    callback = client.get("/api/v1/auth/google/callback?code=test-code&state=test-state", follow_redirects=False)
    assert callback.status_code in (302, 307)
    assert callback.headers["location"] == "http://frontend.test/auth/callback?status=success"
    assert "sarojastra_access_token=" in callback.headers["set-cookie"]

    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "google.user@example.com"
    assert me.json()["provider"] == "google"

    client.get("/api/v1/auth/google/callback?code=test-code&state=test-state", follow_redirects=False)
    assert db_session.query(User).filter(User.email == "google.user@example.com").count() == 1


def test_google_callback_links_to_an_existing_email_user(client, db_session, monkeypatch):
    fake_oauth = FakeOAuth()
    oauth_settings = Settings(
        google_client_id="test-client-id",
        google_client_secret="test-client-secret",
        google_redirect_uri="http://localhost:8000/api/v1/auth/google/callback",
        frontend_url="http://frontend.test",
    )
    monkeypatch.setattr(auth_router, "settings", oauth_settings)
    monkeypatch.setattr(auth_router, "oauth", fake_oauth)

    client.post(
        "/api/v1/auth/register",
        json={"name": "Existing User", "email": "google.user@example.com", "password": "initial-password"},
    )
    existing_user = db_session.query(User).filter(User.email == "google.user@example.com").one()

    callback = client.get("/api/v1/auth/google/callback?code=test-code&state=test-state", follow_redirects=False)
    linked_user = db_session.query(User).filter(User.email == "google.user@example.com").one()
    assert callback.status_code in (302, 307)
    assert linked_user.id == existing_user.id
    assert linked_user.google_id == "google-user-123"
    assert linked_user.password_hash is not None
