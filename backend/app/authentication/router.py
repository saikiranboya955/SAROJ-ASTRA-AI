import logging

from authlib.integrations.base_client.errors import OAuthError
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from starlette.responses import RedirectResponse

from app.authentication.dependencies import get_current_user
from app.authentication.email import EmailDeliveryError, email_service
from app.authentication.jwt import ACCESS_TOKEN_COOKIE, create_access_token
from app.authentication.oauth import oauth
from app.authentication.service import auth_service
from app.core.config import get_settings
from app.database.database import get_db
from app.models import User
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])
settings = get_settings()
logger = logging.getLogger(__name__)


def _set_auth_cookie(response: Response, user: User) -> str:
    token = create_access_token(str(user.id))
    response.set_cookie(
        key=ACCESS_TOKEN_COOKIE,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.app_env == "production",
        max_age=settings.jwt_access_token_expire_minutes * 60,
        path="/",
    )
    return token


def _clear_auth_cookie(response: Response) -> None:
    response.delete_cookie(key=ACCESS_TOKEN_COOKIE, httponly=True, samesite="lax", path="/")


@router.post("/register", response_model=AuthResponse)
def register(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    if payload.confirm_password and payload.password != payload.confirm_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Passwords do not match")
    try:
        user = auth_service.register_user(db, name=payload.name, email=payload.email, password=payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc)) from exc

    # In strict REGISTER -> LOGIN flow, user is created and redirected to login page.
    # No auth cookie is set on register.
    return AuthResponse(
        access_token="",
        token_type="bearer",
        user=UserResponse.model_validate(user),
        message="Registration successful. Please sign in with your email and password.",
    )


@router.get("/providers")
def get_auth_providers() -> dict[str, bool]:
    return {
        "google": settings.google_oauth_configured,
        "github": settings.github_oauth_configured,
        "email": settings.email_configured,
    }


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    user = auth_service.authenticate_user(db, email=payload.email, password=payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")

    token = _set_auth_cookie(response, user)
    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user),
        message="Login successful",
    )


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.post("/logout")
def logout(response: Response) -> dict[str, str]:
    _clear_auth_cookie(response)
    return {"message": "Logged out successfully"}


@router.post("/forgot-password", response_model=ForgotPasswordResponse, status_code=status.HTTP_202_ACCEPTED)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)) -> ForgotPasswordResponse:
    if not settings.email_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset email delivery is unavailable. Please try again later.",
        )

    user = db.query(User).filter(User.email == payload.email.lower()).first()
    # Google-only accounts deliberately have no password to reset. Use the
    # same response as an unknown email address to avoid account enumeration.
    if user and user.password_hash:
        raw_token = auth_service.create_password_reset_token(db, user=user)
        try:
            email_service.send_password_reset_email(recipient=user.email, raw_token=raw_token)
        except EmailDeliveryError:
            # The token is unusable if delivery failed, and neither the token
            # nor email address is written to logs or sent to the client.
            auth_service.invalidate_password_reset_token(db, raw_token=raw_token)
            logger.error("Password reset email delivery failed")
            # Keep the externally observable result identical to an unknown
            # email address, so an SMTP outage cannot become an enumeration
            # oracle. The failed token was invalidated above.

    return ForgotPasswordResponse(
        message="If an account exists for that email, a password reset link has been sent.",
    )


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    success = auth_service.reset_password_with_token(db, raw_token=payload.token, new_password=payload.new_password)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token.",
        )
    return {"message": "Password has been reset successfully. You can now log in with your new password."}


@router.get("/google/login")
async def google_login(request: Request):
    if not settings.google_oauth_configured:
        if request.query_params.get("redirect") == "1" or "text/html" in request.headers.get("accept", ""):
            return RedirectResponse(
                url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=unconfigured&provider=Google"
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI.",
        )
    redirect_uri = settings.google_redirect_uri
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request, response: Response, db: Session = Depends(get_db)):
    if not settings.google_oauth_configured:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=unconfigured&provider=Google")

    try:
        token = await oauth.google.authorize_access_token(request)
    except OAuthError:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=failed&provider=Google")

    userinfo = token.get("userinfo")
    google_id = userinfo.get("sub") if userinfo else None
    email = userinfo.get("email") if userinfo else None
    if not google_id or not email or userinfo.get("email_verified") is False:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=invalid_user&provider=Google")

    user = auth_service.get_or_create_google_user(
        db,
        google_id=google_id,
        email=email,
        name=userinfo.get("name") or email.split("@")[0],
    )

    redirect = RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/auth/callback?status=success")
    _set_auth_cookie(redirect, user)
    return redirect


@router.get("/github/login")
async def github_login(request: Request):
    if not settings.github_oauth_configured:
        if request.query_params.get("redirect") == "1" or "text/html" in request.headers.get("accept", ""):
            return RedirectResponse(
                url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=unconfigured&provider=GitHub"
            )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GitHub OAuth is not configured. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and GITHUB_REDIRECT_URI.",
        )
    redirect_uri = settings.github_redirect_uri
    return await oauth.github.authorize_redirect(request, redirect_uri)


@router.get("/github/callback")
async def github_callback(request: Request, response: Response, db: Session = Depends(get_db)):
    if not settings.github_oauth_configured:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=unconfigured&provider=GitHub")

    try:
        token = await oauth.github.authorize_access_token(request)
    except OAuthError:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=failed&provider=GitHub")

    # Fetch user info from github API
    resp = await oauth.github.get("user", token=token)
    userinfo = resp.json()
    github_id = str(userinfo.get("id")) if userinfo.get("id") else None
    
    # Github email might be private, we need to fetch emails endpoint
    email = userinfo.get("email")
    if not email:
        email_resp = await oauth.github.get("user/emails", token=token)
        emails = email_resp.json()
        primary = next((e for e in emails if e.get("primary")), None)
        if primary:
            email = primary.get("email")
        elif emails:
            email = emails[0].get("email")

    if not github_id or not email:
        return RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/login?oauth_error=invalid_user&provider=GitHub")

    user = auth_service.get_or_create_github_user(
        db,
        github_id=github_id,
        email=email,
        name=userinfo.get("name") or userinfo.get("login") or email.split("@")[0],
    )

    redirect = RedirectResponse(url=f"{settings.frontend_url.rstrip('/')}/auth/callback?status=success")
    _set_auth_cookie(redirect, user)
    return redirect
