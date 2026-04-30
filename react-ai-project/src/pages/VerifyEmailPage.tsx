import { useRef, useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import { Button } from "primereact/button";
import { apiService } from "@/common/apiService";
import { extractApiError, showToastError } from "@/common/utils";
import { ROUTES } from "@/routes/routes";

const OTP_LENGTH = 6;

function VerifyEmailPage() {
  const toastRef = useRef<Toast>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const email: string = (location.state as { email?: string })?.email ?? "";

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!email) navigate(ROUTES.login, { replace: true });
  }, [email, navigate]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [resendCooldown]);

  function handleChange(index: number, value: string) {
    const char = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = char;
    setDigits(next);
    if (char && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    const next = [...digits];
    pasted.split("").forEach((ch, i) => { next[i] = ch; });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  }

  async function handleVerify() {
    const otp = digits.join("");
    if (otp.length < OTP_LENGTH) {
      showToastError(toastRef, "Incomplete", "Please enter all 6 digits.");
      return;
    }
    setLoading(true);
    try {
      await apiService.post({
        endpoint: "/api/v1/users/verify-otp",
        payload: { email, otp },
      });
      toastRef.current?.show({
        severity: "success",
        summary: "Verified!",
        detail: "Your email has been verified. Please log in.",
        life: 3000,
      });
      setTimeout(() => navigate(ROUTES.login, { replace: true }), 3000);
    } catch (err) {
      showToastError(toastRef, "Error", extractApiError(err, "Invalid or expired OTP."));
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    try {
      await apiService.post({
        endpoint: "/api/v1/users/resend-otp",
        payload: { email },
      });
      toastRef.current?.show({
        severity: "info",
        summary: "Sent!",
        detail: "A new code has been sent to your email.",
        life: 3000,
      });
      setResendCooldown(60);
      setDigits(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } catch (err) {
      showToastError(toastRef, "Error", extractApiError(err, "Failed to resend OTP."));
    }
  }

  return (
    <>
      <Toast ref={toastRef} />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <div className="flex w-full max-w-[380px] flex-col items-center gap-6 text-center">

          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
            <i className="pi pi-envelope text-2xl text-white" />
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-semibold text-white">Check your email</h1>
            <p className="text-sm text-white/50 leading-relaxed">
              We sent a 6-digit code to<br />
              <span className="text-white/80 font-medium">{email}</span>
            </p>
          </div>

          <div className="flex gap-3" onPaste={handlePaste}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="h-14 w-12 rounded-xl border border-white/25 bg-white/10 text-center text-xl font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition focus:border-white/60 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/20"
              />
            ))}
          </div>

          <Button
            label={loading ? "Verifying…" : "Verify Email"}
            unstyled
            disabled={loading}
            onClick={handleVerify}
            className="h-[54px] w-full rounded-full bg-white px-8 text-base font-medium text-black shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white/70 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <p className="text-sm text-white/40">
            Didn't receive the code?{" "}
            {resendCooldown > 0 ? (
              <span className="text-white/30">Resend in {resendCooldown}s</span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="text-white/70 underline underline-offset-2 transition hover:text-white"
              >
                Resend
              </button>
            )}
          </p>

          <button
            type="button"
            onClick={() => navigate(ROUTES.login)}
            className="text-sm text-white/30 transition hover:text-white/60"
          >
            ← Back to Login
          </button>
        </div>
      </div>
    </>
  );
}

export default VerifyEmailPage;
