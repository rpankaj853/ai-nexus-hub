import os
import resend
from dotenv import load_dotenv

load_dotenv()

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@prnexus.site")
APP_NAME = "AI Nexus"


def send_otp_email(to_email: str, firstname: str, otp: str) -> None:
    if not RESEND_API_KEY:
        raise RuntimeError("RESEND_API_KEY is not configured.")

    resend.api_key = RESEND_API_KEY

    html = f"""
    <!DOCTYPE html>
    <html>
    <body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#09090b;padding:40px 20px;">
        <tr>
          <td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background-color:#18181b;border-radius:16px;border:1px solid rgba(255,255,255,0.08);overflow:hidden;">
              <tr>
                <td style="background:linear-gradient(135deg,#7c3aed,#4f46e5);padding:32px;text-align:center;">
                  <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">{APP_NAME}</h1>
                  <p style="margin:8px 0 0;color:rgba(255,255,255,0.75);font-size:14px;">Email Verification</p>
                </td>
              </tr>
              <tr>
                <td style="padding:40px 32px;">
                  <p style="margin:0 0 8px;color:rgba(255,255,255,0.6);font-size:14px;">Hi {firstname},</p>
                  <p style="margin:0 0 32px;color:rgba(255,255,255,0.85);font-size:16px;line-height:1.6;">
                    Use the verification code below to confirm your email address. This code expires in <strong style="color:#a78bfa;">10 minutes</strong>.
                  </p>

                  <div style="background-color:#09090b;border:1px solid rgba(167,139,250,0.3);border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;">
                    <p style="margin:0 0 8px;color:rgba(255,255,255,0.4);font-size:12px;text-transform:uppercase;letter-spacing:1.5px;">Verification Code</p>
                    <p style="margin:0;color:#ffffff;font-size:42px;font-weight:700;letter-spacing:12px;font-family:'Courier New',monospace;">{otp}</p>
                  </div>

                  <p style="margin:0;color:rgba(255,255,255,0.35);font-size:13px;line-height:1.5;">
                    If you didn't create an account with {APP_NAME}, you can safely ignore this email.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:20px 32px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
                  <p style="margin:0;color:rgba(255,255,255,0.25);font-size:12px;">&copy; 2025 {APP_NAME} &middot; prnexus.site</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    """

    resend.Emails.send({
        "from": FROM_EMAIL,
        "to": to_email,
        "subject": f"{otp} is your {APP_NAME} verification code",
        "html": html,
    })
