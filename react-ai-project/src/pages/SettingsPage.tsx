import { useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { Toast } from "primereact/toast";
import { apiService } from "@/common/apiService";
import { showToastError, extractApiError } from "@/common/utils";
import { USER_KEY } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

type Section = "plan" | "change-password";

const MENU_ITEMS: { id: Section; icon: string; label: string }[] = [
  { id: "plan", icon: "pi-credit-card", label: "Plan" },
  { id: "change-password", icon: "pi-lock", label: "Change Password" },
];

interface ChangePasswordForm {
  current_password: string;
  new_password: string;
  confirm_new_password: string;
}

const EMPTY_FORM: ChangePasswordForm = {
  current_password: "",
  new_password: "",
  confirm_new_password: "",
};

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  premium: "Premium",
  elite: "Elite",
};

const PLAN_COLORS: Record<string, string> = {
  free: "text-white/50",
  premium: "text-violet-300",
  elite: "text-amber-300",
};

function PlanSection() {
  const raw = localStorage.getItem(USER_KEY);
  const profile = raw ? JSON.parse(raw) : null;
  const plan: string = profile?.plan ?? "free";
  const expiresAt: string | null = profile?.plan_expires_at ?? null;

  const formattedExpiry = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : null;

  const isPaid = plan !== "free";

  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white">Your Plan</h2>
        <p className="mt-1 text-sm text-white/45">Current subscription details.</p>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-white/15 bg-white/8 px-5 py-4">
          <p className="text-xs font-medium text-white/50 mb-1">Active Plan</p>
          <p className={`text-2xl font-bold ${PLAN_COLORS[plan] ?? "text-white"}`}>
            {PLAN_LABELS[plan] ?? plan}
          </p>
        </div>

        {isPaid && formattedExpiry && (
          <div className="rounded-xl border border-white/15 bg-white/8 px-5 py-4">
            <p className="text-xs font-medium text-white/50 mb-1">Renews / Expires On</p>
            <p className="text-base font-semibold text-white">{formattedExpiry}</p>
            <p className="mt-1 text-xs text-white/40">Your plan will automatically downgrade to Free if not renewed.</p>
          </div>
        )}

        {!isPaid && (
          <div className="rounded-xl border border-white/15 bg-white/8 px-5 py-4">
            <p className="text-xs font-medium text-white/50 mb-1">Unlock More</p>
            <p className="text-sm text-white/70">Upgrade to Premium or Elite to access advanced features.</p>
          </div>
        )}

        <NavLink
          to={ROUTES.upgrade}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-black transition hover:bg-white/90"
        >
          <i className="pi pi-arrow-up-right text-sm" />
          {isPaid ? "Manage Plan" : "Upgrade Now"}
        </NavLink>
      </div>
    </div>
  );
}

function ChangePasswordSection() {
  const toastRef = useRef<Toast>(null);
  const [form, setForm] = useState<ChangePasswordForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.current_password || !form.new_password || !form.confirm_new_password) {
      showToastError(toastRef, "Validation", "All fields are required.");
      return;
    }
    if (form.new_password !== form.confirm_new_password) {
      showToastError(toastRef, "Validation", "New passwords do not match.");
      return;
    }
    if (form.new_password.length < 8) {
      showToastError(toastRef, "Validation", "New password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      await apiService.put({
        endpoint: "/api/v1/users/change-password",
        payload: form,
      });
      toastRef.current?.show({ severity: "success", summary: "Success", detail: "Password updated successfully.", life: 3000 });
      setForm(EMPTY_FORM);
    } catch (err: unknown) {
      showToastError(toastRef, "Error", extractApiError(err, "Failed to update password. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  const fields: {
    name: keyof ChangePasswordForm;
    label: string;
    show: boolean;
    toggle: () => void;
  }[] = [
    { name: "current_password", label: "Current Password", show: showCurrent, toggle: () => setShowCurrent((v) => !v) },
    { name: "new_password", label: "New Password", show: showNew, toggle: () => setShowNew((v) => !v) },
    { name: "confirm_new_password", label: "Confirm New Password", show: showConfirm, toggle: () => setShowConfirm((v) => !v) },
  ];

  return (
    <div className="w-full max-w-md">
      <Toast ref={toastRef} />
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white">Change Password</h2>
        <p className="mt-1 text-sm text-white/45">Update your account password below.</p>
      </div>

      <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
        {fields.map(({ name, label, show, toggle }) => (
          <div key={name} className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-white/50">{label}</label>
            <div className="relative">
              <input
                name={name}
                type={show ? "text" : "password"}
                value={form[name]}
                onChange={handleChange}
                autoComplete="new-password"
                placeholder={label}
                className="h-11 w-full rounded-xl border border-white/15 bg-white/8 px-4 pr-11 text-sm text-white outline-none placeholder:text-white/35 focus:border-white/30 transition"
              />
              <button
                type="button"
                onClick={toggle}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition"
                tabIndex={-1}
              >
                <i className={`pi ${show ? "pi-eye-slash" : "pi-eye"} text-sm`} />
              </button>
            </div>
          </div>
        ))}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
        >
          {loading ? (
            <><i className="pi pi-spin pi-spinner text-sm" /> Updating...</>
          ) : (
            <><i className="pi pi-check text-sm" /> Update Password</>
          )}
        </button>
      </form>
    </div>
  );
}

function SettingsPage() {
  const [active, setActive] = useState<Section>("plan");

  return (
    <div className="relative z-10 flex min-h-screen flex-col px-4 pt-6 pb-16 text-white sm:px-6 sm:pt-28">
      <div className="mx-auto w-full max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <span className="mb-2 inline-block rounded-full border border-white/15 bg-white/5 px-4 py-1 text-xs font-medium text-white/60">
            Settings
          </span>
          <h1 className="text-3xl font-bold tracking-tight">Account Settings</h1>
          <p className="mt-1.5 text-sm text-white/45">Manage your account preferences and security.</p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
          {/* Sidebar */}
          <aside className="shrink-0 sm:w-52">
            <nav className="flex flex-row gap-1 rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur-md sm:flex-col">
              {MENU_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActive(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active === item.id
                      ? "bg-white/15 text-white"
                      : "text-white/55 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <i className={`pi ${item.icon} text-base`} />
                  {item.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Content panel */}
          <div className="flex-1 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md sm:p-8">
            {active === "plan" && <PlanSection />}
            {active === "change-password" && <ChangePasswordSection />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
