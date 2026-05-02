import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "primereact/toast";
import { apiService, TOKEN_KEYS } from "@/common/apiService";
import { showToastError, extractApiError } from "@/common/utils";
import { USER_KEY, type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string };
  theme: { color: string };
  handler: (response: RazorpayResponse) => void;
  modal: { ondismiss: () => void };
}

interface RazorpayInstance {
  open: () => void;
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface OrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  plan: string;
  name: string;
  email: string;
}

interface Plan {
  id: string;
  name: string;
  queries: number;
  price: string;
  highlight: boolean;
  badge?: string;
  features: string[];
}

const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    queries: 3,
    price: "₹0",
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
    price: "₹299",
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
    price: "₹599",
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
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const isLoggedIn = !!localStorage.getItem(TOKEN_KEYS.access);
  const stored = localStorage.getItem(USER_KEY);
  const currentPlan: UserProfile["plan"] = stored
    ? (JSON.parse(stored) as UserProfile).plan ?? "free"
    : "free";

  async function handleCancelPlan() {
    setLoadingPlan("free");
    try {
      await apiService.post({ endpoint: "/api/v1/billing/cancel-plan" });
      const storedUser = localStorage.getItem(USER_KEY);
      if (storedUser) {
        const user = JSON.parse(storedUser) as UserProfile;
        localStorage.setItem(USER_KEY, JSON.stringify({ ...user, plan: "free" }));
      }
      toastRef.current?.show({
        severity: "info",
        summary: "Plan Cancelled",
        detail: "You are now on the Free plan.",
        life: 4000,
      });
      setTimeout(() => navigate(ROUTES.home), 4000);
    } catch (err) {
      showToastError(toastRef, "Error", extractApiError(err, "Failed to cancel plan. Please try again."));
    } finally {
      setLoadingPlan(null);
      setShowCancelConfirm(false);
    }
  }

  async function handleUpgrade(planId: string) {
    if (planId === "free") return;
    setLoadingPlan(planId);

    try {
      const order = await apiService.post<OrderResponse>({
        endpoint: "/api/v1/billing/create-order",
        payload: { plan: planId },
      });

      const options: RazorpayOptions = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "PRNexus",
        description: `${planId.charAt(0).toUpperCase() + planId.slice(1)} Plan — Monthly`,
        order_id: order.order_id,
        prefill: { name: order.name, email: order.email },
        theme: { color: "#7c3aed" },
        handler: async (response: RazorpayResponse) => {
          try {
            await apiService.post({
              endpoint: "/api/v1/billing/verify-payment",
              payload: {
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
                plan: planId,
              },
            });

            // Update local user profile
            const storedUser = localStorage.getItem(USER_KEY);
            if (storedUser) {
              const user = JSON.parse(storedUser) as UserProfile;
              localStorage.setItem(USER_KEY, JSON.stringify({ ...user, plan: planId }));
            }

            toastRef.current?.show({
              severity: "success",
              summary: "Payment Successful!",
              detail: `You are now on the ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan.`,
              life: 4000,
            });

            setTimeout(() => navigate(ROUTES.home), 4000);
          } catch (err) {
            showToastError(toastRef, "Verification Failed", extractApiError(err, "Payment received but verification failed. Contact support."));
          } finally {
            setLoadingPlan(null);
          }
        },
        modal: {
          ondismiss: () => setLoadingPlan(null),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      showToastError(toastRef, "Error", extractApiError(err, "Failed to start checkout. Please try again."));
      setLoadingPlan(null);
    }
  }

  const planOrder = ["free", "premium", "elite"];

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center px-6 pt-6 sm:pt-28 pb-16 text-white">
      <Toast ref={toastRef} />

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
              ) : plan.id === "free" && currentPlan !== "free" ? (
                <button
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={!!loadingPlan}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-red-400/30 text-sm font-semibold text-red-400/70 transition hover:border-red-400/60 hover:text-red-400 disabled:opacity-50"
                >
                  {loadingPlan === "free" ? (
                    <><i className="pi pi-spin pi-spinner text-sm" /> Cancelling…</>
                  ) : (
                    <><i className="pi pi-times text-sm" /> Cancel Plan</>
                  )}
                </button>
              ) : (
                <button
                  onClick={() => !isCurrent && plan.id !== "free" && handleUpgrade(plan.id)}
                  disabled={isCurrent || !!loadingPlan || plan.id === "free"}
                  className={`flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold transition ${
                    isCurrent || plan.id === "free"
                      ? "bg-white/10 text-white/40 cursor-default"
                      : "border border-white/20 text-white hover:bg-white/10"
                  } disabled:opacity-60`}
                >
                  {isLoading ? (
                    <><i className="pi pi-spin pi-spinner text-sm" /> Opening checkout…</>
                  ) : isCurrent ? (
                    <><i className="pi pi-check text-sm" /> Current Plan</>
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

      {/* Cancel confirmation dialog */}
      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-6">
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#18181b] p-7 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
              <i className="pi pi-exclamation-triangle text-xl text-red-400" />
            </div>
            <h2 className="mb-2 text-lg font-semibold text-white">Cancel your plan?</h2>
            <p className="mb-6 text-sm text-white/50 leading-relaxed">
              You'll be downgraded to the Free plan immediately and lose access to your current quota. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 h-11 rounded-full border border-white/15 text-sm font-medium text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                Keep Plan
              </button>
              <button
                onClick={handleCancelPlan}
                disabled={!!loadingPlan}
                className="flex-1 h-11 rounded-full bg-red-500/80 text-sm font-medium text-white transition hover:bg-red-500 disabled:opacity-50"
              >
                {loadingPlan === "free" ? <i className="pi pi-spin pi-spinner" /> : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UpgradePage;
