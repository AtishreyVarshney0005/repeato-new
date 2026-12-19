import { useState } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, Utensils, Percent, Megaphone, Users, Store, Settings, LogOut, Menu, X, Bell,
  CreditCard, ScrollText, ShieldCheck, Search, Layers,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { Avatar, Logo, cx } from '../components/ui/index.jsx';
import ImpersonationBar from './ImpersonationBar.jsx';

const NAV = {
  restaurant: [
    { to: '/restaurant', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/restaurant/orders', label: 'Live Orders', icon: Receipt },
    { to: '/restaurant/menu', label: 'Menu', icon: Utensils },
    { to: '/restaurant/charges', label: 'Charges & GST', icon: Percent },
    { to: '/restaurant/campaigns', label: 'Campaigns & Rewards', icon: Megaphone },
    { to: '/restaurant/customers', label: 'Customers', icon: Users },
    { to: '/restaurant/profile', label: 'Restaurant Profile', icon: Store },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/restaurants', label: 'Restaurants', icon: Store },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/orders', label: 'Orders', icon: Receipt },
    { to: '/admin/transactions', label: 'Transactions', icon: CreditCard },
    { to: '/admin/campaigns', label: 'Campaigns & Coupons', icon: Megaphone },
    { to: '/admin/audit', label: 'Audit Logs', icon: ScrollText },
    { to: '/admin/pages', label: 'All App Pages', icon: Layers },
    { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
  ],
};

export default function DashboardLayout({ area }) {
  const { currentUser, db, logout } = useStore();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const restaurant = area === 'restaurant' ? db.restaurants.find((r) => r.id === currentUser.restaurantId) : null;
  if (area === 'restaurant' && !restaurant) return <Navigate to="/restaurant/onboarding" replace />;
  const pendingOrders = area === 'restaurant' ? db.orders.filter((o) => o.restaurantId === restaurant.id && o.status === 'placed').length : 0;
  const pendingRestaurants = area === 'admin' ? db.restaurants.filter((r) => r.status === 'pending').length : 0;

  const Sidebar = (
    <aside className="flex h-full w-64 flex-col bg-ink text-gray-300">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo dark size="sm" />
        <button className="lg:hidden p-1" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      {restaurant && (
        <div className="mx-3 mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="text-2xl">{restaurant.emoji}</span>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{restaurant.name}</div>
            <div className="text-xs capitalize">{restaurant.status === 'active' ? '🟢 Live' : `🟡 ${restaurant.status}`}</div>
          </div>
        </div>
      )}
      {area === 'admin' && (
        <div className="mx-3 mb-3 flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-xs font-semibold text-white"><ShieldCheck size={16} className="text-brand-400" /> Super Admin Console</div>
      )}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV[area].map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setOpen(false)}
            className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-brand-500 text-white' : 'hover:bg-white/5 hover:text-white')}>
            <n.icon size={18} /> <span className="flex-1">{n.label}</span>
            {n.to === '/restaurant/orders' && pendingOrders > 0 && <span className="rounded-full bg-white px-1.5 text-[11px] font-bold text-brand-600">{pendingOrders}</span>}
            {n.to === '/admin/restaurants' && pendingRestaurants > 0 && <span className="rounded-full bg-white px-1.5 text-[11px] font-bold text-brand-600">{pendingRestaurants}</span>}
          </NavLink>
        ))}
      </nav>
      <button onClick={() => { logout(); navigate('/login'); }} className="m-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/5 hover:text-white"><LogOut size={18} /> Log out</button>
    </aside>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <ImpersonationBar />
      <div className="flex">
        <div className="sticky top-0 hidden h-screen lg:block">{Sidebar}</div>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative h-full w-64" onClick={(e) => e.stopPropagation()}>{Sidebar}</div>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-black/5 bg-white/90 px-4 backdrop-blur sm:px-6">
            <button className="lg:hidden rounded-lg p-2 hover:bg-gray-100" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div className="relative hidden sm:block w-full max-w-sm">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input h-10 bg-canvas border-transparent pl-9" placeholder="Search anything…" />
            </div>
            <div className="ml-auto flex items-center gap-3">
              <button className="relative rounded-full p-2 hover:bg-gray-100" aria-label="Notifications"><Bell size={20} /><span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-500" /></button>
              <div className="flex items-center gap-2">
                <Avatar name={currentUser.name} size={34} />
                <div className="hidden sm:block leading-tight">
                  <div className="text-sm font-semibold">{currentUser.name}</div>
                  <div className="text-xs capitalize text-muted">{area === 'admin' ? 'Administrator' : 'Owner'}</div>
                </div>
              </div>
            </div>
          </header>
          <main className="p-4 sm:p-6 max-w-[1400px]">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
