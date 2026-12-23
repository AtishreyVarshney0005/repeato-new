import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useStore } from './context/StoreContext.jsx';
import { HOME_FOR } from './lib/navigation.js';

import CustomerLayout from './layouts/CustomerLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Landing from './pages/public/Landing.jsx';

export { HOME_FOR };

const LegalPage = lazy(() => import('./pages/public/LegalPage.jsx'));
const Login = lazy(() => import('./pages/auth/Login.jsx'));
const AdminLogin = lazy(() => import('./pages/auth/AdminLogin.jsx'));
const Signup = lazy(() => import('./pages/auth/Signup.jsx'));

const CustomerHome = lazy(() => import('./pages/customer/Home.jsx'));
const SelectCafes = lazy(() => import('./pages/customer/SelectCafes.jsx'));
const Explore = lazy(() => import('./pages/customer/Explore.jsx'));
const RestaurantMenu = lazy(() => import('./pages/customer/RestaurantMenu.jsx'));
const Cart = lazy(() => import('./pages/customer/Cart.jsx'));
const Payment = lazy(() => import('./pages/customer/Payment.jsx'));
const OrderSuccess = lazy(() => import('./pages/customer/OrderSuccess.jsx'));
const Orders = lazy(() => import('./pages/customer/Orders.jsx'));
const OrderDetail = lazy(() => import('./pages/customer/OrderDetail.jsx'));
const Rewards = lazy(() => import('./pages/customer/Rewards.jsx'));
const Profile = lazy(() => import('./pages/customer/Profile.jsx'));
const Notifications = lazy(() => import('./pages/customer/Notifications.jsx'));

const RDashboard = lazy(() => import('./pages/restaurant/Dashboard.jsx'));
const ROrders = lazy(() => import('./pages/restaurant/Orders.jsx'));
const RMenu = lazy(() => import('./pages/restaurant/Menu.jsx'));
const RCharges = lazy(() => import('./pages/restaurant/Charges.jsx'));
const RCampaigns = lazy(() => import('./pages/restaurant/Campaigns.jsx'));
const RCreateCampaign = lazy(() => import('./pages/restaurant/CreateCampaign.jsx'));
const RCustomers = lazy(() => import('./pages/restaurant/Customers.jsx'));
const RProfile = lazy(() => import('./pages/restaurant/Profile.jsx'));
const ROnboarding = lazy(() => import('./pages/restaurant/Onboarding.jsx'));

const ADashboard = lazy(() => import('./pages/admin/Dashboard.jsx'));
const ARestaurants = lazy(() => import('./pages/admin/Restaurants.jsx'));
const ARestaurantDetail = lazy(() => import('./pages/admin/RestaurantDetail.jsx'));
const AUsers = lazy(() => import('./pages/admin/Users.jsx'));
const AUserDetail = lazy(() => import('./pages/admin/UserDetail.jsx'));
const AOrders = lazy(() => import('./pages/admin/Orders.jsx'));
const ATransactions = lazy(() => import('./pages/admin/Transactions.jsx'));
const ASales = lazy(() => import('./pages/admin/Sales.jsx'));
const ARestaurantSales = lazy(() => import('./pages/admin/RestaurantSales.jsx'));
const ACampaigns = lazy(() => import('./pages/admin/Campaigns.jsx'));
const AReviews = lazy(() => import('./pages/admin/Reviews.jsx'));
const AAudit = lazy(() => import('./pages/admin/AuditLogs.jsx'));
const ASettings = lazy(() => import('./pages/admin/Settings.jsx'));
const APages = lazy(() => import('./pages/admin/AppPages.jsx'));

/**
 * Client-side role guard – UX only. Real authorisation MUST be enforced by the
 * API on every request (role + ownership checks), never by the front end.
 */
function RequireRole({ role, children }) {
  const { currentUser, authStatus, authError } = useStore();
  const loc = useLocation();
  if (authStatus === 'checking') return <div className="grid min-h-screen place-items-center text-sm text-muted">Checking your account…</div>;
  if (authStatus === 'error') {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div><p className="font-semibold">Unable to load your account.</p><p className="mt-1 text-sm text-muted">{authError}</p><Link className="mt-3 inline-block font-semibold text-brand-600" to="/login">Return to sign in</Link></div>
      </div>
    );
  }
  if (!currentUser) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (currentUser.role !== role) return <Navigate to={HOME_FOR[currentUser.role] || '/login'} replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { currentUser, apiToken, authStatus, authError, verifyAdminSession, logout } = useStore();
  const [status, setStatus] = useState(apiToken ? 'checking' : 'login');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authStatus === 'checking') {
      setStatus('checking');
      return undefined;
    }
    if (authStatus === 'error') {
      setError(authError);
      setStatus('login');
      return undefined;
    }
    if (!apiToken) {
      setStatus('login');
      return undefined;
    }

    let active = true;
    setStatus('checking');
    verifyAdminSession().then((result) => {
      if (!active) return;
      if (result.error || result.user?.role !== 'admin' || result.user.id !== currentUser?.id) {
        logout();
        setError(result.error || "This account isn't an administrator. Sign in with an administrator account or continue to user login.");
        setStatus('login');
        return;
      }
      setError('');
      setStatus('authenticated');
    });

    return () => { active = false; };
  }, [apiToken, authError, authStatus, currentUser?.id, logout, verifyAdminSession]);

  if (status === 'checking') {
    return <div className="grid min-h-screen place-items-center text-sm text-muted">Checking admin access…</div>;
  }
  if (status !== 'authenticated') return <AdminLogin initialError={error} />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function ScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const targets = document.querySelectorAll('#root .card, #root section');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });

    targets.forEach((target, index) => {
      target.classList.add('scroll-reveal');
      target.style.setProperty('--scroll-reveal-delay', `${(index % 4) * 65}ms`);
      observer.observe(target);
    });

    return () => {
      observer.disconnect();
      targets.forEach((target) => {
        target.classList.remove('scroll-reveal', 'is-visible');
        target.style.removeProperty('--scroll-reveal-delay');
      });
    };
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <ScrollReveal />
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted" role="status">Loading page…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/privacy-policy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/app" element={<RequireRole role="customer"><CustomerLayout /></RequireRole>}>
            <Route index element={<CustomerHome />} />
            <Route path="select-cafes" element={<SelectCafes />} />
            <Route path="explore" element={<Explore />} />
            <Route path="r/:id" element={<RestaurantMenu />} />
            <Route path="cart" element={<Cart />} />
            <Route path="pay" element={<Payment />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="orders/:id/success" element={<OrderSuccess />} />
            <Route path="rewards" element={<Rewards />} />
            <Route path="profile" element={<Profile />} />
            <Route path="notifications" element={<Notifications />} />
          </Route>

          <Route path="/restaurant/onboarding" element={<RequireRole role="restaurant"><ROnboarding /></RequireRole>} />
          <Route path="/restaurant" element={<RequireRole role="restaurant"><DashboardLayout area="restaurant" /></RequireRole>}>
            <Route index element={<RDashboard />} />
            <Route path="orders" element={<ROrders />} />
            <Route path="menu" element={<RMenu />} />
            <Route path="charges" element={<RCharges />} />
            <Route path="campaigns" element={<RCampaigns />} />
            <Route path="campaigns/new" element={<RCreateCampaign />} />
            <Route path="customers" element={<RCustomers />} />
            <Route path="profile" element={<RProfile />} />
          </Route>

          <Route path="/admin" element={<RequireAdmin><DashboardLayout area="admin" /></RequireAdmin>}>
            <Route index element={<ADashboard />} />
            <Route path="restaurants" element={<ARestaurants />} />
            <Route path="restaurants/:id" element={<ARestaurantDetail />} />
            <Route path="users" element={<AUsers />} />
            <Route path="users/:id" element={<AUserDetail />} />
            <Route path="orders" element={<AOrders />} />
            <Route path="transactions" element={<ATransactions />} />
            <Route path="sales" element={<ASales />} />
            <Route path="sales/:restaurantId" element={<ARestaurantSales />} />
            <Route path="campaigns" element={<ACampaigns />} />
            <Route path="reviews" element={<AReviews />} />
            <Route path="audit" element={<AAudit />} />
            <Route path="settings" element={<ASettings />} />
            <Route path="pages" element={<APages />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
