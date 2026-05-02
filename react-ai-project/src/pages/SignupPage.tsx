import { apiService } from "@/common/apiService";
import { validateSignupForm, showToastError, extractApiError } from "@/common/utils";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

const INPUT_CLASS =
  "h-[54px] w-full rounded-full border border-white/25 bg-white/10 px-6 text-base text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition placeholder:text-white/50 focus:border-white/50 focus:bg-white/15 focus:shadow-none focus:outline-none focus:ring-2 focus:ring-white/20";

function SignupPage() {
  const toastRef = useRef<Toast>(null);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    username: "",
    firstname: "",
    lastname: "",
    email: "",
    password1: "",
    password2: "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit() {
    if (!validateSignupForm(form, toastRef)) return;
    setLoading(true);
    try {
      await apiService.post({
        endpoint: "/api/v1/users/signup",
        payload: form,
      });
      const email = form.email;
      setForm({ username: "", firstname: "", lastname: "", email: "", password1: "", password2: "" });
      navigate(ROUTES.verifyEmail, { state: { email } });
    } catch (err: unknown) {
      showToastError(toastRef, "Error", extractApiError(err, "Signup failed. Please try again."));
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
            placeholder="Username"
            value={form.username}
            onChange={handleChange}
            autoComplete="off"
            className={INPUT_CLASS}
          />

          <div className="flex gap-5">
            <InputText
              unstyled
              name="firstname"
              placeholder="First Name"
              value={form.firstname}
              onChange={handleChange}
              autoComplete="off"
              className={INPUT_CLASS}
            />
            <InputText
              unstyled
              name="lastname"
              placeholder="Last Name"
              value={form.lastname}
              onChange={handleChange}
              autoComplete="off"
              className={INPUT_CLASS}
            />
          </div>

          <InputText
            unstyled
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            autoComplete="off"
            className={INPUT_CLASS}
          />

          <div className="relative">
            <InputText
              unstyled
              name="password1"
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={form.password1}
              onChange={handleChange}
              autoComplete="new-password"
              className={INPUT_CLASS + " pr-14"}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((c) => !c)}
              className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <i className={`pi ${showPassword ? "pi-eye-slash" : "pi-eye"} text-xl`} />
            </button>
          </div>

          <div className="relative">
            <InputText
              unstyled
              name="password2"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm Password"
              value={form.password2}
              onChange={handleChange}
              autoComplete="new-password"
              className={INPUT_CLASS + " pr-14"}
            />
            <button
              type="button"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              onClick={() => setShowConfirmPassword((c) => !c)}
              className="absolute right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <i className={`pi ${showConfirmPassword ? "pi-eye-slash" : "pi-eye"} text-xl`} />
            </button>
          </div>

          <Button
            label={loading ? "Creating account…" : "Sign Up"}
            icon={loading ? "pi pi-spin pi-spinner" : undefined}
            iconPos="left"
            unstyled
            disabled={loading}
            onClick={handleSubmit}
            className="mx-auto h-[54px] min-w-[190px] rounded-full bg-white px-8 text-xl font-medium text-black shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition hover:bg-white/90 focus:outline-none focus:ring-2 focus:ring-white/70 focus:ring-offset-2 focus:ring-offset-transparent disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          />

          <p className="text-center text-sm text-white/50">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => navigate(ROUTES.login)}
              className="text-white/80 underline underline-offset-2 transition hover:text-white"
            >
              Back to Login
            </button>
          </p>
        </div>
      </div>
    </>
  );
}

export default SignupPage;
