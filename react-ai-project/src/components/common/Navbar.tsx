import { useEffect } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { TOKEN_KEYS } from "@/common/apiService";
import { type UserProfile } from "@/pages/LoginPage";
import { ROUTES } from "@/routes/routes";

const isLoggedIn = () => !!localStorage.getItem(TOKEN_KEYS.access);

const NAV_LINKS = [
  { to: ROUTES.home, icon: "pi-home", label: "Home" },
  { to: ROUTES.products, icon: "pi-th-large", label: "Products" },
  { to: ROUTES.about, icon: "pi-info-circle", label: "About" },
  { to: ROUTES.settings, icon: "pi-cog", label: "Settings" },
];

function PlanBadge({ plan }: { plan: string | undefined }) {
  return (
    <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
      plan === "elite"
        ? "bg-amber-400/15 text-amber-300 border border-amber-400/30"
        : plan === "premium"
        ? "bg-violet-400/15 text-violet-300 border border-violet-400/30"
        : "bg-white/10 text-white/40 border border-white/10"
    }`}>
      <i className={`pi text-[9px] ${plan === "elite" ? "pi-crown" : plan === "premium" ? "pi-star-fill" : "pi-user"}`} />
      {plan ?? "free"}
    </span>
  );
}

interface NavbarProps {
  profileOpen: boolean;
  setProfileOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  user: UserProfile | null;
  onLogout: () => void;
  panelRef: React.RefObject<HTMLDivElement | null>;
}

function Navbar({ profileOpen, setProfileOpen, user, onLogout, panelRef }: NavbarProps) {
  const location = useLocation();
  const loggedIn = isLoggedIn();

  useEffect(() => {
    setProfileOpen(false);
  }, [location.pathname]);

  const initials = user ? `${user.firstname[0]}${user.lastname[0]}` : null;

  return (
    <>
      {/* ── Mobile nav: relative (in document flow) ── */}
      <div className="sm:hidden relative z-50" ref={panelRef}>
        <nav className="mx-4 mt-4 flex items-center justify-between rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-white shadow-[0_18px_60px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <NavLink to={ROUTES.home} className="flex items-center gap-2 text-lg font-semibold">
            <img src="/logo.png" alt="PRNexus" className="h-8 w-8 rounded-full" />
            <span>PRNexus</span>
          </NavLink>

          {loggedIn ? (
            <div className="flex items-center gap-0.5">
              {NAV_LINKS.map(({ to, icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={label}
                  className={({ isActive }) =>
                    `flex h-8 w-8 items-center justify-center rounded-full transition ${
                      isActive ? "bg-white/15 text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
                    }`
                  }
                >
                  <i className={`pi ${icon} text-sm`} />
                </NavLink>
              ))}
              <button
                onClick={() => setProfileOpen((o) => !o)}
                className="ml-1 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-xs font-semibold uppercase transition hover:bg-white/20"
              >
                {initials ?? <i className="pi pi-user text-sm" />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-sm font-semibold">
              <NavLink to={ROUTES.signup} className="text-white/70 transition hover:text-white">Sign Up</NavLink>
              <NavLink to={ROUTES.login} className="text-white/70 transition hover:text-white">Login</NavLink>
            </div>
          )}
        </nav>

        {/* Mobile panel — fixed overlay, above all stacking contexts */}
        {profileOpen && loggedIn && (
          <div
            className="fixed top-18 left-4 right-4 z-9999 rounded-2xl border border-white/15 bg-black/70 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {user && (
              <div className="mb-2 px-2 pb-2 border-b border-white/10">
                <p className="text-sm font-semibold text-white">{user.firstname} {user.lastname}</p>
                <p className="text-xs text-white/50 truncate">{user.email}</p>
                <PlanBadge plan={user.plan} />
              </div>
            )}
            <NavLink
              to={ROUTES.upgrade}
              onClick={() => setProfileOpen(false)}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <i className="pi pi-star text-base" />
              Upgrade Plan
            </NavLink>
            <button
              onClick={onLogout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <i className="pi pi-sign-out text-base" />
              Logout
            </button>
          </div>
        )}
      </div>

      {/* ── Desktop nav: absolute positioned ── */}
      <nav className="hidden sm:flex absolute left-1/2 top-6 z-20 w-[calc(100%-2rem)] max-w-190 -translate-x-1/2 items-center justify-between rounded-full border border-white/15 bg-white/5 px-5 py-3 text-white shadow-[0_18px_60px_rgba(0,0,0,0.22)] backdrop-blur-xl md:px-6">
        <NavLink to={ROUTES.home} className="flex items-center gap-3 text-xl font-semibold">
          <img src="/logo.png" alt="PRNexus" className="h-9 w-9 rounded-full" />
          <span>PRNexus</span>
        </NavLink>

        {loggedIn ? (
          <div className="flex items-center gap-1">
            {NAV_LINKS.map(({ to, icon, label }) => (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={({ isActive }) =>
                  `flex h-9 w-9 items-center justify-center rounded-full transition ${
                    isActive ? "bg-white/15 text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <i className={`pi ${icon} text-base`} />
              </NavLink>
            ))}

            <div className="relative ml-2" ref={panelRef}>
              <button
                onClick={() => setProfileOpen((o) => !o)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-sm font-semibold uppercase transition hover:bg-white/20"
              >
                {initials ?? <i className="pi pi-user text-base" />}
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 top-11 w-56 rounded-2xl border border-white/15 bg-white/10 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {user && (
                    <div className="mb-2 px-2 pb-2 border-b border-white/10">
                      <p className="text-sm font-semibold text-white">{user.firstname} {user.lastname}</p>
                      <p className="text-xs text-white/50 truncate">{user.email}</p>
                      <PlanBadge plan={user.plan} />
                    </div>
                  )}
                  <NavLink
                    to={ROUTES.upgrade}
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    <i className="pi pi-star text-base" />
                    Upgrade Plan
                  </NavLink>
                  <button
                    onClick={onLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/80 transition hover:bg-white/10 hover:text-white"
                  >
                    <i className="pi pi-sign-out text-base" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-5 text-base font-semibold">
            <NavLink to={ROUTES.signup} className="text-white/70 transition hover:text-white">Sign Up</NavLink>
            <NavLink to={ROUTES.login} className="text-white/70 transition hover:text-white">Login</NavLink>
          </div>
        )}
      </nav>
    </>
  );
}

export default Navbar;
