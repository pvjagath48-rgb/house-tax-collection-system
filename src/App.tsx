import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { AuthProvider, useAuth } from './auth/AuthContext';
import Brand from './components/Brand';
import { ErrorState, LoadingState } from './components/PortalPrimitives';
import PortalLayout from './components/PortalLayout';
import type { AppRole } from './lib/supabase';

const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const CitizenDashboard = lazy(() => import('./pages/CitizenDashboard'));
const ComplaintsPage = lazy(() => import('./pages/ComplaintsPage'));
const LandingPage = lazy(() => import('./pages/LandingPage'));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage'));
const PropertiesPage = lazy(() => import('./pages/PropertiesPage'));
const PropertyDetailPage = lazy(() => import('./pages/PropertyDetailPage'));
const TaxAssessmentsPage = lazy(() => import('./pages/TaxAssessmentsPage'));

function PageLoading() {
  return <div className="portal-state-screen"><LoadingState label="Preparing your page" /></div>;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Protected({ roles, children }: { roles: AppRole[]; children?: ReactNode }) {
  const { session, profile, loading, profileError } = useAuth();
  if (loading) return <div className="portal-state-screen"><LoadingState label="Checking your secure session" /></div>;
  if (!session) return <Navigate to="/login" replace />;
  if (profileError) {
    return (
      <div className="profile-recovery-screen">
        <Brand />
        <div className="recovery-card"><span className="auth-emblem"><ShieldAlert size={18} /></span><span className="section-index">ACCOUNT ACCESS / SETUP CHECK</span><h1>Your records are not ready yet.</h1><p>{profileError}</p><p>Sign-in can only continue after the database schema and account profile are available.</p><div className="recovery-actions"><Link className="button button-outline" to="/"><ArrowLeft size={15} /> Return home</Link></div></div>
      </div>
    );
  }
  if (!profile) return <div className="portal-state-screen"><ErrorState message="Your authenticated account has no database profile. Confirm the email and review the profile creation trigger." /></div>;
  if (!roles.includes(profile.role)) {
    return <Navigate to={profile.role === 'admin' || profile.role === 'tax_officer' ? '/admin' : '/citizen'} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
}

function NotFound() {
  return <main className="not-found"><Brand /><span className="section-index">404 / ROUTE NOT FOUND</span><h1>That record isn’t here.</h1><p>The page may have moved or your account may not have access to it.</p><Link className="button button-lime" to="/">Return to public home</Link></main>;
}

function AppRoutes() {
  const { pathname } = useLocation();
  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'House Tax — Civic, considered.',
      '/login': 'Sign in — House Tax',
      '/register': 'Create account — House Tax',
      '/citizen': 'Resident overview — House Tax',
      '/admin': 'Municipal operations — House Tax',
    };
    document.title = titles[pathname] || 'House Tax — Civic services';
  }, [pathname]);

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/login.html" element={<Navigate to="/login" replace />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/register.html" element={<Navigate to="/register" replace />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
          <Route path="/forgot-password.html" element={<Navigate to="/forgot-password" replace />} />
          <Route path="/update-password" element={<AuthPage mode="update" />} />

          <Route element={<Protected roles={['citizen', 'tax_officer', 'admin']} />}>
            <Route element={<PortalLayout />}>
              <Route path="/citizen" element={<CitizenDashboard />} />
              <Route path="/citizen-dashboard.html" element={<Navigate to="/citizen" replace />} />
              <Route path="/properties" element={<PropertiesPage />} />
              <Route path="/manage-properties.html" element={<Navigate to="/properties" replace />} />
              <Route path="/properties/:id" element={<PropertyDetailPage />} />
              <Route path="/property-details.html" element={<PropertyDetailPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/payment-history.html" element={<Navigate to="/payments" replace />} />
              <Route path="/complaints" element={<ComplaintsPage />} />
              <Route path="/complaints.html" element={<Navigate to="/complaints" replace />} />
              <Route element={<Protected roles={['admin', 'tax_officer']} />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin-dashboard.html" element={<Navigate to="/admin" replace />} />
                <Route path="/tax" element={<TaxAssessmentsPage />} />
                <Route path="/manage-tax.html" element={<Navigate to="/tax" replace />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default function App() {
  useEffect(() => {
    const theme = localStorage.getItem('house-tax-theme');
    document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
