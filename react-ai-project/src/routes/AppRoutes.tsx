import { lazy, Suspense, type ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { TOKEN_KEYS } from "@/common/apiService";
import { ROUTES } from "@/routes/routes";

// Each page/layout is its own chunk, so the landing page does not download three.js, PrimeReact, etc.
const LoginPage = lazy(() => import("@/pages/LoginPage"));
const SignupPage = lazy(() => import("@/pages/SignupPage"));
const HomePage = lazy(() => import("@/pages/HomePage"));
const AboutPage = lazy(() => import("@/pages/AboutPage"));
const QueryNestPage = lazy(() => import("@/pages/QueryNestPage"));
const UpgradePage = lazy(() => import("@/pages/UpgradePage"));
const SettingsPage = lazy(() => import("@/pages/SettingsPage"));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage"));
const TermsPage = lazy(() => import("@/pages/TermsPage"));
const PrivacyPage = lazy(() => import("@/pages/PrivacyPage"));
const ProductsPage = lazy(() => import("@/pages/ProductsPage"));
const ChatrazePage = lazy(() => import("@/pages/ChatrazePage"));
const VerifyEmailPage = lazy(() => import("@/pages/VerifyEmailPage"));
const PublicLayout = lazy(() => import("@/components/common/PublicLayout"));
const ChatrazeLayout = lazy(() => import("@/components/common/ChatrazeLayout"));
const QueryNestLayout = lazy(() => import("@/components/common/QueryNestLayout"));

type RouteGuardProps = {
  children: ReactElement;
};

function PublicRoute({ children }: RouteGuardProps) {
  return children;
}

export function PrivateRoute({ children }: RouteGuardProps) {
  const isAuthenticated = !!localStorage.getItem(TOKEN_KEYS.access);

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black" />}>
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.home} replace />} />
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.home} element={<HomePage />} />
        <Route
          path={ROUTES.about}
          element={
            <PrivateRoute>
              <AboutPage />
            </PrivateRoute>
          }
        />
        {/* placeholder removed — QueryNest has its own layout below */}
        <Route path={ROUTES.upgrade} element={<UpgradePage />} />
        <Route
          path={ROUTES.settings}
          element={
            <PrivateRoute>
              <SettingsPage />
            </PrivateRoute>
          }
        />
        <Route
          path={ROUTES.login}
          element={
            <PublicRoute>
              <LoginPage />
            </PublicRoute>
          }
        />
        <Route
          path={ROUTES.signup}
          element={
            <PublicRoute>
              <SignupPage />
            </PublicRoute>
          }
        />
        <Route path={ROUTES.terms} element={<TermsPage />} />
        <Route path={ROUTES.privacy} element={<PrivacyPage />} />
        <Route path={ROUTES.verifyEmail} element={<VerifyEmailPage />} />
        <Route
          path={ROUTES.products}
          element={
            <PrivateRoute>
              <ProductsPage />
            </PrivateRoute>
          }
        />
      </Route>
      {/* QueryNest — LightRays background with Navbar/Footer */}
      <Route element={<QueryNestLayout />}>
        <Route
          path={ROUTES.queryNest}
          element={
            <PrivateRoute>
              <QueryNestPage />
            </PrivateRoute>
          }
        />
      </Route>

      {/* Full-screen chat layout (no navbar/footer) */}
      <Route element={<ChatrazeLayout />}>
        <Route
          path={ROUTES.chatraze}
          element={
            <PrivateRoute>
              <ChatrazePage />
            </PrivateRoute>
          }
        />
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  );
}

export default AppRoutes;
