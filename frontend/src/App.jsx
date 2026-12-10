import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { useStore } from './context/StoreContext.jsx';

import CustomerLayout from './layouts/CustomerLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';

import Landing from './pages/public/Landing.jsx';
import Login from './pages/auth/Login.jsx';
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

export const HOME_FOR = { customer: '/app', restaurant: '/restaurant', admin: '/admin' };

/**
 * Client-side role guard – UX only. Real authorisation MUST be enforced by the
 * API on every request (role + ownership checks), never by the front end.
 */
function RequireRole({ role, children }) {
  const { currentUser } = useStore();
  const loc = useLocation();
  if (!currentUser) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (currentUser.role !== role) return <Navigate to={HOME_FOR[currentUser.role]} replace />;
  return children;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Landing />} />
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

        <Route path="/admin" element={<RequireRole role="admin"><DashboardLayout area="admin" /></RequireRole>}>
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
