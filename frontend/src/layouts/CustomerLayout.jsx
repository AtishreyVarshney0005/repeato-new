import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Compass, ShoppingBag, Gift, User, ShoppingCart, Bell, Wallet, LogOut, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { Avatar, Logo, cx } from '../components/ui/index.jsx';
import { inr } from '../lib/format.js';
import ImpersonationBar from './ImpersonationBar.jsx';

const nav = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/explore', label: 'Explore', icon: Compass },
  { to: '/app/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/app/rewards', label: 'Rewards', icon: Gift },
  { to: '/app/profile', label: 'Profile', icon: User },
];

export default function CustomerLayout() {
  const { currentUser, cart, db, logout } = useStore();
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const cartCount = Object.values(cart.items).reduce((a, b) => a + b, 0);
  const unread = db.notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  const isCafeSelection = pathname === '/app/select-cafes';
  const hideTabs = ['/app/pay', '/app/select-cafes'].some((p) => pathname.startsWith(p)) || pathname.endsWith('/success');

  return (
    <div className="min-h-screen bg-canvas">
      <ImpersonationBar />
      {!isCafeSelection && (
        <header className="sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
            <Link to="/app"><Logo size="sm" /></Link>
            <nav className="ml-6 hidden items-center gap-1 md:flex">
              {nav.slice(0, 4).map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end}
                  className={({ isActive }) => cx('rounded-lg px-3 py-2 text-sm font-semibold transition', isActive ? 'bg-brand-50 text-brand-600' : 'text-gray-600 hover:text-ink')}>
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Link to="/app/rewards" className="hidden items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 sm:flex">
                <Wallet size={14} /> {inr(currentUser.wallet)}
              </Link>
              <Link to="/app/notifications" className="relative rounded-full p-2 hover:bg-gray-100" aria-label="Notifications">
                <Bell size={20} />
                {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
              </Link>
              <Link to="/app/cart" className="relative rounded-full p-2 hover:bg-gray-100" aria-label="Cart">
                <ShoppingCart size={20} />
                {cartCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">{cartCount}</span>}
              </Link>
              <div className="relative hidden md:block">
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-gray-100">
                  <Avatar name={currentUser.name} size={32} />
                  <span className="text-sm font-semibold">{currentUser.name.split(' ')[0]}</span>
                  <ChevronDown size={16} />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-48 card p-1.5" onMouseLeave={() => setMenu(false)}>
                    <Link to="/app/profile" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-gray-50"><User size={16} /> Profile</Link>
                    <button onClick={() => { logout(); navigate('/login'); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={16} /> Log out</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      )}

      <main className={cx(
        'mx-auto max-w-6xl px-4 py-5',
        !hideTabs && 'pb-28 md:pb-10',
        isCafeSelection && 'max-w-none px-0 py-0',
      )}>
        <Outlet />
      </main>

      {!hideTabs && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-white md:hidden safe-bottom">
          <div className="grid grid-cols-5">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-brand-600' : 'text-gray-500')}>
                <n.icon size={21} />{n.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
