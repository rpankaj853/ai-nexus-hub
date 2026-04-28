import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import { apiService, TOKEN_KEYS } from "@/common/apiService";
import { showToastError, extractApiError } from "@/common/utils";
import { USER_KEY, type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

interface Plan {
  id: string;
  name: string;
  queries: number;
  price: string;
  highlight: boolean;
  badge?: string;
  features: string[];
}

interface CheckoutResponse {
  url: string;
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    queries: 3,
    price: "$0",
    highlight: false,
    features: [
      "3 AI queries per day (shared)",
      "QueryNest — PDF & URL Q&A",
      "Chatraze — persistent AI chat",
      "PDF upload in chat",
      "Streamed answers",
      "Community support",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    queries: 50,
    price: "$9",
    highlight: true,
    badge: "Most Popular",
    features: [
      "50 AI queries per day (shared)",
      "QueryNest — PDF & URL Q&A",
      "Chatraze — persistent AI chat",
      "PDF upload in chat",
      "Auto-compact long conversations",
      "Priority email support",
    ],
  },
  {
    id: "elite",
    name: "Elite",
    queries: 100,
    price: "$19",
    highlight: false,
    features: [
      "100 AI queries per day (shared)",
      "QueryNest — PDF & URL Q&A",
      "Chatraze — persistent AI chat",
      "PDF upload in chat",
      "Auto-compact long conversations",
      "Early access to new services",
      "Dedicated support",
    ],
  },
];

function UpgradePage() {
  const navigate = useNavigate();
  const toastRef = useRef<Toast>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  const isLoggedIn = !!localStorage.getItem(TOKEN_KEYS.access);
  const stored = localStorage.getItem(USER_KEY);
  const currentPlan: UserProfile["plan"] = stored ? (JSON.parse(stored) as UserProfile).plan ?? "free" : "free";

  async function handleUpgrade(planId: string) {
    setLoadingPlan(planId);
    try {
      const data = await apiService.post<CheckoutResponse>({
        endpoint: "/api/v1/billing/create-checkout-session",
        payload: { plan: planId },
      });
      window.location.href = data.url;
    } catch (err: unknown) {
      showToastError(toastRef, "Error", extractApiError(err, "Failed to start checkout. Please try again."));
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">
      <Toast ref={toastRef} />

      {/* Header */}
      <div className="mb-12 text-center">
        <span className="mb-3 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
          Pricing
        </span>
        <h1 className="text-4xl font-bold tracking-tight">Choose your plan</h1>
        <p className="mt-3 text-sm text-white/50 max-w-md">
          One plan covers all services — QueryNest and Chatraze share your daily quota.
          Upgrade anytime, cancel anytime.
        </p>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-4xl">
        {PLANS.map((plan) => {
          const isLoading = loadingPlan === plan.id;
          const isCurrent = plan.id === currentPlan;

          return (
            <div
              key={plan.id}
              className={`relative flex w-full flex-col rounded-3xl border p-7 backdrop-blur-md transition-transform hover:-translate-y-1 ${
                isCurrent
                  ? "border-white/40 bg-white/10 shadow-[0_0_60px_rgba(255,255,255,0.07)]"
                  : "border-white/10 bg-white/5"
              }`}
            >
              {/* Current plan badge overrides "Most Popular" */}
              {isCurrent ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-0.5 text-xs font-semibold text-black shadow">
                  Current Plan
                </span>
              ) : plan.badge && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-0.5 text-xs font-semibold text-black shadow">
                  {plan.badge}
                </span>
              )}

              <div className="mb-6">
                <p className="text-sm font-medium text-white/50">{plan.name}</p>
                <div className="mt-1 flex items-end gap-1">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="mb-1 text-sm text-white/40">/ month</span>
                </div>
                <p className="mt-1 text-xs text-white/40">{plan.queries} queries per day</p>
              </div>

              <ul className="mb-8 flex flex-1 flex-col gap-2.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5 text-sm text-white/70">
                    <i className="pi pi-check text-xs text-white/50 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {!isLoggedIn ? (
                <button
                  onClick={() => navigate(ROUTES.login)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/20 text-sm font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  <i className="pi pi-sign-in text-sm" />
                  Login to {plan.id === "free" ? "Get Started" : `Get ${plan.name}`}
                </button>
              ) : (
                <button
                  onClick={() => !isCurrent && handleUpgrade(plan.id)}
                  disabled={isCurrent || !!loadingPlan}
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${
                    isCurrent
                      ? "bg-white text-black cursor-default"
                      : "border border-white/20 text-white hover:bg-white/10"
                  } disabled:opacity-60`}
                >
                  {isLoading ? (
                    <><i className="pi pi-spin pi-spinner text-sm" /> Redirecting...</>
                  ) : isCurrent ? (
                    <><i className="pi pi-check text-sm" /> Current Plan</>
                  ) : ["free", "premium", "elite"].indexOf(plan.id) < ["free", "premium", "elite"].indexOf(currentPlan) ? (
                    `Downgrade to ${plan.name}`
                  ) : (
                    `Upgrade to ${plan.name}`
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <button
        onClick={() => navigate(-1)}
        className="mt-10 flex items-center gap-2 text-sm text-white/40 hover:text-white transition"
      >
        <i className="pi pi-arrow-left text-xs" />
        Go back
      </button>
    </div>
  );
}

export default UpgradePage;
