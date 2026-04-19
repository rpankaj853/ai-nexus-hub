import { useNavigate } from "react-router-dom";
import { TOKEN_KEYS } from "@/common/apiService";
import { ROUTES } from "@/routes/routes";

function NotFoundPage() {
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem(TOKEN_KEYS.access);

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center text-white">
      <p className="text-8xl font-bold text-white/10 select-none">404</p>
      <div className="-mt-8">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-white/50">This page doesn't exist or isn't ready yet.</p>
      </div>
      <button
        onClick={() => navigate(isLoggedIn ? ROUTES.home : ROUTES.login)}
        className="h-11 rounded-full bg-white px-7 text-sm font-medium text-black transition hover:bg-white/90"
      >
        Go back home
      </button>
    </div>
  );
}

export default NotFoundPage;
