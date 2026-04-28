import { useRef, useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import LightRaysBackground from "@/components/common/LightRaysBackground";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { apiService, TOKEN_KEYS } from "@/common/apiService";
import { USER_KEY, type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

export default function QueryNestLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = localStorage.getItem(USER_KEY);
    setUser(stored ? JSON.parse(stored) : null);
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleLogout() {
    try {
      await apiService.post({ endpoint: "/api/v1/users/logout" });
    } catch {
      // silent
    }
    localStorage.removeItem(TOKEN_KEYS.access);
    localStorage.removeItem(TOKEN_KEYS.refresh);
    localStorage.removeItem(USER_KEY);
    setProfileOpen(false);
    navigate(ROUTES.login);
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-[#09090b] overflow-hidden">
      <LightRaysBackground />
      <div className="relative z-10 flex flex-col flex-1">
        <Navbar
          profileOpen={profileOpen}
          setProfileOpen={setProfileOpen}
          user={user}
          onLogout={handleLogout}
          panelRef={panelRef}
        />
        <div className="flex-1">
          <Outlet />
        </div>
        <Footer />
      </div>
    </main>
  );
}
