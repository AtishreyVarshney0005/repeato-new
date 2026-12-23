import { useState } from 'react';
import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, Utensils, Percent, Megaphone, Users, Store, Settings, LogOut, Menu, X, Bell,
  CreditCard, ScrollText, ShieldCheck, Search, Layers, ChevronDown, Star, ChartNoAxesCombined,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { Avatar, Logo, cx } from '../components/ui/index.jsx';
import { getRestaurantImage } from '../components/RestaurantBits.jsx';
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
    { to: '/admin/sales', label: 'Restaurant Sales', icon: ChartNoAxesCombined },
    { to: '/admin/campaigns', label: 'Campaigns & Coupons', icon: Megaphone },
    { to: '/admin/reviews', label: 'Customer Reviews', icon: Star },
    { to: '/admin/audit', label: 'Audit Logs', icon: ScrollText },
    { to: '/admin/pages', label: 'All App Pages', icon: Layers },
    { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
  ],
};

export default function DashboardLayout({ area }) {
  const { currentUser, db, logout } = useStore();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();
  const isAdmin = area === 'admin';
  const restaurant = area === 'restaurant' && currentUser ? db.restaurants.find((r) => r.id === currentUser.restaurantId) : null;
  const restaurantImage = isAdmin ? null : getRestaurantImage(restaurant);
  const displayName = currentUser?.name || (isAdmin ? 'Admin' : 'Restaurant owner');
  const displayEmail = currentUser?.email || '';
  if (area === 'restaurant' && !restaurant) return <Navigate to="/restaurant/onboarding" replace />;
  const pendingOrders = area === 'restaurant' ? db.orders.filter((o) => o.restaurantId === restaurant.id && o.status === 'placed').length : 0;
  const pendingRestaurants = area === 'admin' ? db.restaurants.filter((r) => r.status === 'pending').length : 0;
  const notificationCount = isAdmin ? pendingRestaurants : pendingOrders;
  const renderNavItem = (item) => (
    <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
      className={({ isActive }) => cx(
        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition duration-200',
        isActive
          ? 'bg-gradient-to-r from-brand-500 to-[#ff8a2b] text-white shadow-[0_8px_24px_rgba(255,122,0,0.22)]'
          : 'text-gray-400 hover:translate-x-0.5 hover:bg-white/[0.06] hover:text-white',
      )}>
      <item.icon size={18} className="shrink-0 transition-transform group-hover:scale-105" />
      <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
      {item.to === '/restaurant/orders' && pendingOrders > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/15 px-1 text-[10px] font-bold text-white">{pendingOrders}</span>}
      {item.to === '/admin/restaurants' && pendingRestaurants > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/15 px-1 text-[10px] font-bold text-white">{pendingRestaurants}</span>}
    </NavLink>
  );

  const Sidebar = (
    <aside className={cx(
      'relative flex h-full flex-col text-gray-300',
      isAdmin
        ? 'w-56 overflow-hidden rounded-[26px] border border-white/[0.08] bg-gradient-to-b from-[#1b1715] via-[#131110] to-[#0d0c0b] shadow-[0_20px_60px_rgba(17,17,17,0.24)]'
        : 'w-64 overflow-hidden bg-[#14110f]',
    )}
      style={!isAdmin ? {
        ...(restaurantImage ? {
          backgroundImage: `linear-gradient(to bottom, rgba(20, 17, 15, 0.98) 0%, rgba(20, 17, 15, 0.96) 58%, rgba(20, 17, 15, 0.25) 100%), url(${restaurantImage})`,
        } : {}),
        backgroundPosition: 'center bottom',
        backgroundSize: 'cover',
      } : undefined}
    >
      {isAdmin && <>
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-20 h-64 w-64 rounded-full bg-brand-500/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 h-60 w-60 rounded-full bg-orange-600/10 blur-3xl" />
      </>}
      <div className={cx(
        'relative flex items-center justify-between px-5',
        isAdmin ? 'h-[76px] border-b border-white/[0.08]' : 'h-16',
      )}>
        <Logo dark size={isAdmin ? 'md' : 'sm'} />
        <button className="rounded-lg p-1 transition hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
      </div>
      {restaurant && (
        <div className="mx-3 mb-3 flex items-center gap-3 rounded-xl bg-white/5 p-3">
          {restaurantImage
            ? <img src={restaurantImage} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
            : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-2xl">{restaurant.emoji}</span>}
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{restaurant.name}</div>
            <div className="text-xs capitalize">{restaurant.status === 'active' ? '🟢 Live' : `🟡 ${restaurant.status}`}</div>
          </div>
        </div>
      )}
      {isAdmin && (
        <div className="relative mx-3 mt-4 mb-2 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300"><ShieldCheck size={20} /></span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gray-500">Workspace</p>
            <p className="mt-0.5 truncate text-xs font-semibold text-gray-100">Super Admin Console</p>
          </div>
          <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.7)]" title="Secure session" />
        </div>
      )}
      <nav className="relative flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {isAdmin ? <>
          <p className="px-3 pt-3 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-gray-600">Overview</p>
          {NAV.admin.slice(0, 6).map(renderNavItem)}
          <p className="px-3 pt-5 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-gray-600">Platform tools</p>
          {NAV.admin.slice(6).map(renderNavItem)}
        </> : NAV[area].map(renderNavItem)}
      </nav>
      {isAdmin ? (
        <div className="relative mx-3 mb-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-2.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/15 text-brand-300"><Avatar name={displayName} size={30} color={isAdmin ? '#f97316' : undefined} /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="mt-0.5 truncate text-[10px] text-gray-500">Administrator</p>
            </div>
            <button type="button" onClick={() => { logout(); navigate('/login'); }} className="rounded-lg p-2 text-gray-500 transition hover:bg-red-500/10 hover:text-red-300" aria-label="Log out"><LogOut size={16} /></button>
          </div>
          <div className="mt-2 flex items-center gap-1.5 px-1 text-[9px] text-gray-500"><ShieldCheck size={11} className="text-emerald-400" /> Protected admin session</div>
        </div>
      ) : (
        <button onClick={() => { logout(); navigate('/login'); }} className="m-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/5 hover:text-white"><LogOut size={18} /> Log out</button>
      )}
    </aside>
  );

  return (
    <div className="app-page-backdrop min-h-screen">
      <ImpersonationBar />
      <div className="flex">
        <div className={`sticky top-0 hidden h-screen shrink-0 lg:block ${isAdmin ? 'w-60' : 'w-64'}`}>
          <div className={isAdmin ? 'm-2 h-[calc(100vh-16px)]' : 'h-screen'}>{Sidebar}</div>
        </div>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative h-full" onClick={(e) => e.stopPropagation()}>{Sidebar}</div>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <header className={cx(
            'sticky top-0 z-30 flex h-16 items-center gap-3 px-4 backdrop-blur sm:px-6',
            isAdmin
              ? 'mx-3 mt-3 rounded-2xl border border-black/5 bg-white/95 shadow-sm sm:mx-5'
              : 'border-b border-black/5 bg-white/90',
          )}>
            <button className="lg:hidden rounded-lg p-2 hover:bg-gray-100" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <div className="relative hidden sm:block w-full max-w-sm">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input className="input h-10 bg-canvas border-transparent pl-9" placeholder="Search anything…" />
            </div>
            <div className="ml-auto flex items-center gap-3">
              <button
                className="relative rounded-full p-2 hover:bg-gray-100"
                aria-label={notificationCount ? `${notificationCount} pending ${isAdmin ? 'restaurant approvals' : 'orders'}` : 'No pending notifications'}
                title={notificationCount ? `${notificationCount} pending` : 'No pending notifications'}
                onClick={() => navigate(isAdmin ? '/admin/restaurants' : '/restaurant/orders')}
              >
                <Bell size={20} />
                {notificationCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{notificationCount}</span>}
              </button>
              <div className="relative">
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-xl p-1.5 text-left hover:bg-gray-50"
                  aria-expanded={profileOpen}
                  aria-label="Open account menu"
                  onClick={() => setProfileOpen((value) => !value)}
                >
                  <Avatar name={displayName} size={36} color={isAdmin ? '#f97316' : undefined} />
                  <div className="hidden sm:block leading-tight">
                    <div className="text-sm font-semibold">{displayName}</div>
                    <div className="text-xs capitalize text-muted">{area === 'admin' ? 'Administrator' : 'Owner'}</div>
                  </div>
                  <ChevronDown size={16} className="hidden text-muted sm:block" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 top-full z-40 mt-2 w-48 rounded-xl border border-black/5 bg-white p-2 shadow-lg">
                    <div className="border-b px-3 py-2">
                      <div className="truncate text-sm font-semibold">{displayName}</div>
                      <div className="truncate text-xs text-muted">{displayEmail}</div>
                    </div>
                    <button
                      type="button"
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                      onClick={() => { setProfileOpen(false); logout(); navigate('/login'); }}
                    >
                      <LogOut size={16} /> Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className={cx('max-w-[1400px] p-4 sm:p-6', isAdmin && 'admin-main max-w-none')}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
