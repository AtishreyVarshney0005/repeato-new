import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useStore } from './context/StoreContext.jsx';
import { HOME_FOR } from './lib/navigation.js';

import CustomerLayout from './layouts/CustomerLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

import Landing from './pages/public/Landing.jsx';
import LegalPage from './pages/public/LegalPage.jsx';
import Login from './pages/auth/Login.jsx';
import AdminLogin from './pages/auth/AdminLogin.jsx';
import Signup from './pages/auth/Signup.jsx';

import CustomerHome from './pages/customer/Home.jsx';
import SelectCafes from './pages/customer/SelectCafes.jsx';
import Explore from './pages/customer/Explore.jsx';
import RestaurantMenu from './pages/customer/RestaurantMenu.jsx';
import Cart from './pages/customer/Cart.jsx';
import Payment from './pages/customer/Payment.jsx';
import OrderSuccess from './pages/customer/OrderSuccess.jsx';
import Orders from './pages/customer/Orders.jsx';
import OrderDetail from './pages/customer/OrderDetail.jsx';
import Rewards from './pages/customer/Rewards.jsx';
import Profile from './pages/customer/Profile.jsx';
import Notifications from './pages/customer/Notifications.jsx';

import RDashboard from './pages/restaurant/Dashboard.jsx';
import ROrders from './pages/restaurant/Orders.jsx';
import RMenu from './pages/restaurant/Menu.jsx';
import RCharges from './pages/restaurant/Charges.jsx';
import RCampaigns from './pages/restaurant/Campaigns.jsx';
import RCreateCampaign from './pages/restaurant/CreateCampaign.jsx';
import RCustomers from './pages/restaurant/Customers.jsx';
import RProfile from './pages/restaurant/Profile.jsx';
import ROnboarding from './pages/restaurant/Onboarding.jsx';

import ADashboard from './pages/admin/Dashboard.jsx';
import ARestaurants from './pages/admin/Restaurants.jsx';
import ARestaurantDetail from './pages/admin/RestaurantDetail.jsx';
import AUsers from './pages/admin/Users.jsx';
import AUserDetail from './pages/admin/UserDetail.jsx';
import AOrders from './pages/admin/Orders.jsx';
import ATransactions from './pages/admin/Transactions.jsx';
import ACampaigns from './pages/admin/Campaigns.jsx';
import AAudit from './pages/admin/AuditLogs.jsx';
import ASettings from './pages/admin/Settings.jsx';
import APages from './pages/admin/AppPages.jsx';

export { HOME_FOR };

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
          <Route path="campaigns" element={<ACampaigns />} />
          <Route path="audit" element={<AAudit />} />
          <Route path="settings" element={<ASettings />} />
          <Route path="pages" element={<APages />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
