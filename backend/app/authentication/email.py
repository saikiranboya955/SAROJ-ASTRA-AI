import smtplib
from email.message import EmailMessage
from html import escape
from urllib.parse import urlencode

from app.core.config import Settings, get_settings


class EmailDeliveryError(RuntimeError):
    """Raised when a configured SMTP server cannot deliver a message."""


class EmailService:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()

    def send_password_reset_email(self, *, recipient: str, raw_token: str) -> None:
        if not self.settings.email_configured:
            raise EmailDeliveryError("SMTP delivery is not configured")

        reset_link = (
            f"{self.settings.frontend_url.rstrip('/')}/reset-password?"
            f"{urlencode({'token': raw_token})}"
        )
        message = EmailMessage()
        message["Subject"] = "Reset your SarojAstra AI password"
        message["From"] = self.settings.email_from
        message["To"] = recipient
        message.set_content(
            "A password reset was requested for your SarojAstra AI account.\n\n"
            f"Open this link to choose a new password:\n{reset_link}\n\n"
            "This link expires soon and can only be used once. If you did not request it, you can ignore this email."
        )
        message.add_alternative(
            "<p>A password reset was requested for your SarojAstra AI account.</p>"
            f"<p><a href=\"{escape(reset_link, quote=True)}\">Reset your password</a></p>"
            "<p>This link expires soon and can only be used once. If you did not request it, you can ignore this email.</p>",
            subtype="html",
        )

        try:
            with smtplib.SMTP(
                host=self.settings.smtp_host,
                port=self.settings.smtp_port,
                timeout=self.settings.smtp_timeout_seconds,
            ) as smtp:
                smtp.ehlo()
                if self.settings.smtp_use_tls:
                    smtp.starttls()
                    smtp.ehlo()
                if self.settings.smtp_user:
                    smtp.login(self.settings.smtp_user, self.settings.smtp_password)
                smtp.send_message(message)
        except (OSError, smtplib.SMTPException) as exc:
            raise EmailDeliveryError("SMTP delivery failed") from exc


email_service = EmailService()
