import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiService } from "@/common/apiService";
import { USER_KEY, type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

function PaymentSuccessPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const plan = searchParams.get("plan") ?? "premium";
  const [countdown, setCountdown] = useState(5);
  const [synced, setSynced] = useState(false);

  // Re-fetch user profile so the stored plan is up to date
  useEffect(() => {
    apiService
      .get<UserProfile>({ endpoint: "http://127.0.0.1:8000/api/v1/users/me" })
      .then((profile) => {
        const { id, username, email, firstname, lastname, isSuperAdmin, plan } = profile;
        localStorage.setItem(USER_KEY, JSON.stringify({ id, username, email, firstname, lastname, isSuperAdmin, plan }));
        setSynced(true);
      })
      .catch(() => setSynced(true)); // proceed even if re-fetch fails
  }, []);

  // Auto-redirect countdown
  useEffect(() => {
    if (!synced) return;
    if (countdown === 0) {
      navigate(ROUTES.home);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown, synced, navigate]);

  const planLabel = plan.charAt(0).toUpperCase() + plan.slice(1);

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-white text-center">
      {/* Icon */}
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
        <i className="pi pi-check-circle text-4xl text-emerald-400" />
      </div>

      {/* Message */}
      <div>
        <h1 className="text-3xl font-bold">Payment successful!</h1>
        <p className="mt-2 text-base text-white/60">
          You're now on the <span className="font-semibold text-white">{planLabel}</span> plan.
        </p>
        <p className="mt-1 text-sm text-white/40">
          Your daily query limit has been updated.
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-col items-center gap-3">
        <button
          onClick={() => navigate(ROUTES.home)}
          className="h-11 rounded-full bg-white px-8 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          Go to Home
        </button>
        {synced && (
          <p className="text-xs text-white/30">
            Redirecting in {countdown}s…
          </p>
        )}
      </div>
    </div>
  );
}

export default PaymentSuccessPage;
