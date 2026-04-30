import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import HomePage from "@/pages/HomePage";
import AboutPage from "@/pages/AboutPage";
import QueryNestPage from "@/pages/QueryNestPage";
import UpgradePage from "@/pages/UpgradePage";
import PaymentSuccessPage from "@/pages/PaymentSuccessPage";
import PaymentCancelPage from "@/pages/PaymentCancelPage";
import SettingsPage from "@/pages/SettingsPage";
import NotFoundPage from "@/pages/NotFoundPage";
import TermsPage from "@/pages/TermsPage";
import PrivacyPage from "@/pages/PrivacyPage";
import ProductsPage from "@/pages/ProductsPage";
import ChatrazePage from "@/pages/ChatrazePage";
import VerifyEmailPage from "@/pages/VerifyEmailPage";
import PublicLayout from "@/components/common/PublicLayout";
import ChatrazeLayout from "@/components/common/ChatrazeLayout";
import QueryNestLayout from "@/components/common/QueryNestLayout";
import { TOKEN_KEYS } from "@/common/apiService";
import { ROUTES } from "@/routes/routes";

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
          path={ROUTES.paymentSuccess}
          element={
            <PrivateRoute>
              <PaymentSuccessPage />
            </PrivateRoute>
          }
        />
        <Route
          path={ROUTES.paymentCancel}
          element={
            <PrivateRoute>
              <PaymentCancelPage />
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
  );
}

export default AppRoutes;
