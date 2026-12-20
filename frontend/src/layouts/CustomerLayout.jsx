import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Compass, ShoppingBag, Gift, User, ShoppingCart, Bell, Wallet, LogOut, ChevronDown } from 'lucide-react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import 'lenis/dist/lenis.css';
import { useStore } from '../context/StoreContext.jsx';
import { Avatar, Logo, cx } from '../components/ui/index.jsx';
import { inr } from '../lib/format.js';
import ImpersonationBar from './ImpersonationBar.jsx';

gsap.registerPlugin(ScrollTrigger);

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
  const animationRoot = useRef(null);
  const progressFill = useRef(null);
  const isAnimatedCustomerPage = ['/app', '/app/explore', '/app/orders', '/app/rewards'].includes(pathname);
  const cartCount = Object.values(cart.items).reduce((a, b) => a + b, 0);
  const unread = db.notifications.filter((n) => n.userId === currentUser.id && !n.read).length;
  const isCustomerHome = pathname === '/app';
  const isExplorePage = pathname === '/app/explore';
  const isRewardsPage = pathname === '/app/rewards';
  const isOrdersPage = pathname === '/app/orders';
  const isCartPage = pathname === '/app/cart';
  const isPaymentPage = pathname.startsWith('/app/pay');
  const isProfilePage = pathname === '/app/profile';
  const isRestaurantMenuPage = pathname.startsWith('/app/r/');
  const hasPillHeader = isCustomerHome || isExplorePage || isRewardsPage || isOrdersPage || isCartPage || isPaymentPage || isProfilePage || isRestaurantMenuPage;
  const isCafeSelection = pathname === '/app/select-cafes';
  const hideTabs = ['/app/pay', '/app/select-cafes'].some((p) => pathname.startsWith(p)) || pathname.endsWith('/success');

  useEffect(() => {
    if (!isAnimatedCustomerPage) return undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const updateProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
      if (progressFill.current) gsap.set(progressFill.current, { scaleX: Math.min(1, Math.max(0, progress)) });
    };

    if (reducedMotion) {
      window.addEventListener('scroll', updateProgress, { passive: true });
      updateProgress();
      return () => window.removeEventListener('scroll', updateProgress);
    }

    const lenis = new Lenis({ duration: 1.05, smoothWheel: true, syncTouch: false, touchMultiplier: 1 });
    const syncScrollTrigger = () => ScrollTrigger.update();
    lenis.on('scroll', syncScrollTrigger);
    let frameId;
    const raf = (time) => {
      lenis.raf(time);
      frameId = window.requestAnimationFrame(raf);
    };
    frameId = window.requestAnimationFrame(raf);

    const progressTrigger = ScrollTrigger.create({
      start: 0,
      end: () => ScrollTrigger.maxScroll(window),
      onUpdate: (self) => {
        if (progressFill.current) gsap.set(progressFill.current, { scaleX: self.progress });
      },
    });
    const resize = () => ScrollTrigger.refresh();
    window.addEventListener('resize', resize, { passive: true });
    requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      lenis.off('scroll', syncScrollTrigger);
      lenis.destroy();
      progressTrigger.kill();
    };
  }, [isAnimatedCustomerPage]);

  useEffect(() => {
    const root = animationRoot.current;
    if (!isAnimatedCustomerPage || !root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const context = gsap.context(() => {
      gsap.fromTo(root, { autoAlpha: 0, y: 8 }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.36,
        ease: 'power2.out',
        clearProps: 'opacity,visibility,transform',
      });

      gsap.utils.toArray('[data-scroll-reveal]', root).forEach((element) => {
        gsap.fromTo(element, { autoAlpha: 0, y: 22 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.68,
          ease: 'power2.out',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        });
      });

      gsap.utils.toArray('[data-stagger-cards]', root).forEach((grid) => {
        const cards = Array.from(grid.children);
        if (!cards.length) return;
        gsap.fromTo(cards, { autoAlpha: 0, y: 20 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.58,
          stagger: 0.075,
          ease: 'power2.out',
          scrollTrigger: { trigger: grid, start: 'top 88%', once: true },
        });
      });

      if (!window.matchMedia('(max-width: 767px)').matches) {
        gsap.utils.toArray('[data-food-parallax]', root).forEach((element) => {
          gsap.to(element, {
            yPercent: -9,
            ease: 'none',
            scrollTrigger: {
              trigger: element.closest('[data-parallax-section]') || element.parentElement,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          });
        });
      }

      gsap.utils.toArray('[data-floating-food]', root).forEach((element, index) => {
        gsap.to(element, {
          y: index % 2 ? -9 : -13,
          rotation: index % 2 ? 3 : -3,
          duration: 3.8 + index * 0.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      gsap.utils.toArray('[data-count-up]', root).forEach((element) => {
        const target = Number(element.dataset.countUp);
        if (!Number.isFinite(target)) return;
        const counter = { value: 0 };
        gsap.to(counter, {
          value: target,
          duration: 0.85,
          ease: 'power2.out',
          onUpdate: () => { element.textContent = Math.round(counter.value).toLocaleString('en-IN'); },
          scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        });
      });

      gsap.utils.toArray('[data-reward-progress]', root).forEach((element) => {
        gsap.fromTo(element, { scaleX: 0 }, {
          scaleX: 1,
          duration: 0.85,
          ease: 'power2.out',
          scrollTrigger: { trigger: element, start: 'top 92%', once: true },
        });
      });
    }, root);

    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => {
      window.cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, [isAnimatedCustomerPage, pathname]);

  return (
    <div className="app-page-backdrop min-h-screen">
      <ImpersonationBar />
      {isAnimatedCustomerPage && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-orange-100/80">
          <div ref={progressFill} className="h-full origin-left scale-x-0 bg-gradient-to-r from-orange-600 via-orange-400 to-amber-300 will-change-transform" />
        </div>
      )}
      {!isCafeSelection && !isProfilePage && (
        <header className={cx(
          'sticky top-0 z-40 backdrop-blur',
          hasPillHeader
            ? isAnimatedCustomerPage
              ? 'border border-white/70 bg-white/65 shadow-[0_8px_28px_rgba(74,49,28,0.07)] backdrop-blur-xl'
              : 'border-transparent bg-[#fff9f3]'
            : 'border-b border-black/5 bg-white/90',
        )}>
          <div className={cx(
            'mx-auto flex items-center gap-4',
            hasPillHeader
              ? 'mt-3 h-[68px] w-[95%] max-w-none gap-2 rounded-full bg-transparent px-0'
              : 'h-[68px] w-[95%] max-w-none gap-2 px-0',
          )}>
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Link to="/app" className="flex shrink-0 items-center gap-2 rounded-full border border-white/90 bg-white/90 px-3 py-2 shadow-[0_6px_20px_rgba(74,49,28,0.07)] sm:px-4">
                <Logo size="sm" />
                <span className="hidden flex-col text-[9px] font-semibold leading-tight text-gray-600 xl:flex">Eat · Enjoy · Repeat</span>
              </Link>
              <nav className="hidden min-w-0 flex-1 items-center justify-around gap-1 rounded-full border border-white/90 bg-white/75 p-1.5 shadow-[0_6px_20px_rgba(74,49,28,0.07)] backdrop-blur md:flex">
                {nav.slice(0, 4).map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end}
                    className={({ isActive }) => cx('inline-flex items-center gap-2 rounded-full px-2.5 py-2 text-sm font-semibold transition lg:px-3', isActive ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/25' : 'text-gray-700 hover:bg-orange-50')}>
                    <n.icon size={17} />
                    <span className="hidden min-[900px]:inline">{n.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1 rounded-full border border-white/90 bg-white/85 p-1.5 shadow-[0_6px_20px_rgba(74,49,28,0.07)] sm:gap-1.5 sm:px-2">
              <Link to="/app/rewards" className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-2 text-xs font-bold text-brand-700 sm:px-3">
                <Wallet size={16} /> <span className="hidden sm:inline">{inr(currentUser.wallet)}</span><ChevronDown size={13} className="hidden lg:block" />
              </Link>
              <Link to="/app/notifications" className="relative grid h-9 w-9 place-items-center rounded-full text-ink transition hover:bg-orange-50" aria-label="Notifications">
                <Bell size={20} />
                {unread > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
              </Link>
              <Link to="/app/cart" className="relative grid h-9 w-9 place-items-center rounded-full border border-orange-100 bg-gradient-to-br from-orange-50 to-white text-brand-600 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md" aria-label="Cart">
                <ShoppingCart size={20} strokeWidth={2.2} />
                {cartCount > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
              </Link>
              <div className="relative hidden md:block">
                <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1.5 transition hover:bg-orange-50 sm:pr-2">
                  <Avatar name={currentUser.name} size={32} />
                  <span className="hidden text-sm font-semibold xl:inline">{currentUser.name.split(' ')[0]}</span>
                  <ChevronDown size={16} className="hidden xl:block" />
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
        'mx-auto w-[95%] max-w-none',
        !hasPillHeader && !isCafeSelection && 'py-5',
        !hideTabs && 'pb-28 md:pb-10',
      )} ref={animationRoot}>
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
