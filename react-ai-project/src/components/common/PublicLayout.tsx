import { useRef, useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import LoginBackground from "@/components/common/LoginBackground";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import { apiService, TOKEN_KEYS } from "@/common/apiService";
import { USER_KEY, type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";
import { useNavigate } from "react-router-dom";

export default function PublicLayout() {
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
      await apiService.post({ endpoint: "http://127.0.0.1:8000/api/v1/users/logout" });
    } catch {
      // proceed with local cleanup even if API call fails
    }
    localStorage.removeItem(TOKEN_KEYS.access);
    localStorage.removeItem(TOKEN_KEYS.refresh);
    localStorage.removeItem(USER_KEY);
    setProfileOpen(false);
    navigate(ROUTES.login);
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-transparent overflow-hidden">
      <LoginBackground />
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
    </main>
  );
}
