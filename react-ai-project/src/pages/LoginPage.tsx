import { apiService, TOKEN_KEYS } from "@/common/apiService";
import { showToastError, extractApiError } from "@/common/utils";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import { useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  firstname: string;
  lastname: string;
  isSuperAdmin: boolean;
  plan: "free" | "premium" | "elite";
  plan_expires_at: string | null;
}

export const USER_KEY = "user_profile";

const INPUT_CLASS =
  "h-[54px] w-full rounded-full border border-white/25 bg-white/10 px-6 text-base text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition placeholder:text-white/50 focus:border-white/50 focus:bg-white/15 focus:shadow-none focus:outline-none focus:ring-2 focus:ring-white/20";

function LoginPage() {
  const toastRef = useRef<Toast>(null);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ username: "", password: "" });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit() {
    if (!form.username.trim() || !form.password.trim()) {
      showToastError(toastRef, "Required", "Email and password cannot be empty.");
      return;
    }

    setLoading(true);
    try {
      const data = await apiService.post<LoginResponse>({
        endpoint: "/api/v1/users/login",
        payload: form,
      });

      localStorage.setItem(TOKEN_KEYS.access, data.access_token);
      localStorage.setItem(TOKEN_KEYS.refresh, data.refresh_token);

      const profile = await apiService.get<UserProfile>({
        endpoint: "/api/v1/users/me",
      });
      const { id, username, email, firstname, lastname, isSuperAdmin, plan, plan_expires_at } = profile;
      localStorage.setItem(USER_KEY, JSON.stringify({ id, username, email, firstname, lastname, isSuperAdmin, plan, plan_expires_at }));

      setForm({ username: "", password: "" });
      navigate(ROUTES.home);
    } catch (err: unknown) {
      const msg = extractApiError(err, "");
      if (msg === "not_verified") {
        navigate(ROUTES.verifyEmail, { state: { email: form.username } });
        return;
      }
      showToastError(toastRef, "Error", msg || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Toast ref={toastRef} />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-6">
        <div className="flex w-full max-w-[360px] flex-col gap-5">
          <InputText
            unstyled
            name="username"
            placeholder="Email"
            value={form.username}
            onChange={handleChange}
            autoComplete="email"
            className={INPUT_CLASS}
          />

          <div className="relative">
            <InputText
              unstyled
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={form.password}
              onChange={handleChange}
              autoComplete="new-password"
              className={INPUT_CLASS + " pr-14"}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((c) => !c)}
              className="absolute right-4 top-1/2 z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <i className={`pi ${showPassword ? "pi-eye-slash" : "pi-eye"} text-xl`} />
            </button>
          </div>

          <Button
            label={loading ? "Signing in…" : "Get Started"}
            icon={loading ? "pi pi-spin pi-spinner" : undefined}
            iconPos="left"
            unstyled
            disabled={loading}
            onClick={handleSubmit}
            className="mx-auto h-[54px] min-w-[190px] rounded-full bg-white px-8 text-xl font-medium text-black shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-transparent disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          />

          <p className="text-center text-sm text-white/50">
            Don't have an account?{" "}
            <NavLink to={ROUTES.signup} className="text-white underline-offset-2 hover:underline">
              Sign up
            </NavLink>
          </p>
        </div>
      </div>
    </>
  );
}

export default LoginPage;
