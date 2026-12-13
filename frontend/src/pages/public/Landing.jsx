import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, Megaphone, Gift, BarChart3, TrendingUp, Check, Coins, Repeat, QrCode, Store, Star, Menu } from 'lucide-react';
import { useState } from 'react';
import { Button, Logo } from '../../components/ui/index.jsx';
import Footer from '../../components/Footer.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { HOME_FOR, PUBLIC_SECTION_LINKS, scrollToPublicSection } from '../../lib/navigation.js';

export default function Landing() {
  const { currentUser } = useStore();
  const [mobileNav, setMobileNav] = useState(false);
  const cta = currentUser ? HOME_FOR[currentUser.role] : '/signup';

  return (
    <div className="bg-white">
      {/* Hero */}
      <section id="top" className="relative overflow-hidden bg-ink text-white">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-32 right-10 h-72 w-[700px] rotate-[-12deg] rounded-full bg-brand-500/70 blur-2xl" />
        <header className="relative mx-auto flex h-20 max-w-6xl items-center px-4">
          <Logo dark />
          <nav className="ml-10 hidden md:flex gap-7 text-sm text-gray-300">
            {PUBLIC_SECTION_LINKS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="hover:text-white"
                onClick={(event) => {
                  event.preventDefault();
                  scrollToPublicSection(section.id);
                }}
              >
                {section.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto hidden sm:flex gap-2">
            <Link to="/login"><Button variant="outline" className="!bg-transparent !text-white border-white/30 hover:!bg-white/10">Login</Button></Link>
            <Link to={cta}><Button>{currentUser ? 'Open app' : 'Get Started'}</Button></Link>
          </div>
          <button
            type="button"
            className="ml-auto sm:hidden p-2"
            onClick={() => setMobileNav((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileNav}
            aria-controls="mobile-landing-nav"
          >
            <Menu />
          </button>
        </header>
        {mobileNav && (
          <div id="mobile-landing-nav" className="relative mx-4 mb-4 flex flex-col gap-2 rounded-2xl bg-white/10 p-3 sm:hidden">
            {PUBLIC_SECTION_LINKS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded-xl px-3 py-2 text-sm text-gray-200 hover:bg-white/10 hover:text-white"
                onClick={(event) => {
                  event.preventDefault();
                  setMobileNav(false);
                  window.setTimeout(() => scrollToPublicSection(section.id), 0);
                }}
              >
                {section.label}
              </a>
            ))}
            <Link to="/login" onClick={() => setMobileNav(false)}>
              <Button variant="outline" className="w-full !bg-transparent !text-white border-white/30">Login</Button>
            </Link>
            <Link to={cta} onClick={() => setMobileNav(false)}>
              <Button className="w-full">{currentUser ? 'Open app' : 'Get Started'}</Button>
            </Link>
          </div>
        )}

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-6 md:grid-cols-2 md:pt-12">
          <div>
            <span className="chip bg-white/10 text-brand-200">☕ Built for cafes & restaurants</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Turn Customers into Loyal Advocates with <span className="text-brand-500">Repeato</span>
            </h1>
            <p className="mt-4 max-w-md text-gray-300">Order at the table or online, pay your way, and earn coins, stamps and coupons that bring you back to the places you love.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={cta}><Button size="lg" iconRight={ArrowRight}>Start Free</Button></Link>
              <Button
                size="lg"
                variant="ghost"
                icon={PlayCircle}
                className="!text-white hover:!bg-white/10"
                onClick={() => scrollToPublicSection('demo')}
              >
                Try the demo
              </Button>
            </div>
            <div className="mt-8 flex items-center gap-6 text-sm text-gray-400">
              <div><b className="block text-2xl text-white">10k+</b>businesses</div>
              <div><b className="block text-2xl text-white">2.4×</b>repeat visits</div>
              <div><b className="block text-2xl text-white">92%</b>retention</div>
            </div>
          </div>

          {/* Phone mock */}
          <div className="relative mx-auto w-full max-w-sm px-2 pb-16 pt-20 sm:px-0">
            <div className="absolute left-2 top-2 z-10 sm:-left-6">
              <div className="animate-float flex items-center gap-3 rounded-2xl bg-white p-3 text-ink shadow-2xl">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-500"><Star size={20} /></span>
                <div><div className="text-xs text-muted">Earn Points</div><div className="font-bold">+60 coins</div></div>
              </div>
            </div>
            <div className="rounded-[2.5rem] border-[10px] border-ink-700 bg-canvas p-4 text-ink shadow-2xl">
              <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 p-4 text-white">
                <div className="text-xs opacity-80">The Brew House · Gold member</div>
                <div className="mt-1 text-3xl font-extrabold">248 coins</div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`grid h-8 w-8 place-items-center rounded-full ${i < 5 ? 'bg-white text-brand-600' : 'border-2 border-dashed border-white/70'}`}>{i < 5 ? '☕' : '🎁'}</span>)}
                </div>
                <div className="mt-2 text-xs opacity-90">1 more visit → Free Cappuccino</div>
              </div>
              {['☕ Cappuccino · ₹220', '🥑 Avocado Toast · ₹320', '🍫 Brownie · ₹180'].map((t) => (
                <div key={t} className="mt-3 flex min-w-0 items-center gap-2 rounded-xl bg-white p-3 text-sm font-semibold shadow-sm">
                  <span className="min-w-0 flex-1">{t}</span>
                  <span className="shrink-0 rounded-lg bg-brand-500 px-2.5 py-1 text-xs text-white">ADD</span>
                </div>
              ))}
              <div className="mt-3 rounded-xl bg-ink p-3 text-center text-sm font-bold text-white">Pay ₹756 · earn +42 coins</div>
            </div>
            <div className="absolute bottom-0 right-2 z-10 sm:-right-6">
              <div className="animate-float-delayed flex items-center gap-3 rounded-2xl bg-white p-3 text-ink shadow-2xl">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-500"><Gift size={20} /></span>
                <div><div className="text-xs text-muted">Stamp card</div><div className="font-bold">Free Cappuccino</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold tracking-tight">Why choose Repeato?</h2>
        <p className="mt-2 text-center text-muted">A complete loyalty, ordering and retention platform for modern food businesses.</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Megaphone, 'Engaging campaigns', 'Offers, double-coin days, win-back and birthday rewards.'],
            [Gift, 'Reward every order', 'Coins, stamp cards, scratch cards and cashback.'],
            [BarChart3, 'Real-time insights', 'Revenue, repeat rate and campaign ROI at a glance.'],
            [TrendingUp, 'Grow revenue', 'Customers come back 2.4× more often.'],
          ].map(([I, t, d]) => (
            <div key={t} className="card p-6 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-500"><I /></span>
              <h3 className="mt-4 font-bold">{t}</h3>
              <p className="mt-1 text-sm text-muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How */}
      <section id="how" className="bg-canvas py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-3xl font-extrabold tracking-tight">How the loop works</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              [QrCode, '1. Pick your cafe', 'Choose places you\'ve visited or scan the table QR.'],
              [Store, '2. Order your way', 'Dine-in, takeaway or delivery – same menu.'],
              [Coins, '3. Pay & earn', 'UPI, card, wallet or cash. Every order earns coins.'],
              [Repeat, '4. Come back', 'Redeem coins & stamps on your next visit.'],
            ].map(([I, t, d]) => (
              <div key={t} className="card relative p-6">
                <I className="text-brand-500" />
                <h3 className="mt-3 font-bold">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Restaurants */}
      <section id="restaurants" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div className="rounded-3xl bg-gradient-to-br from-brand-50 to-orange-100 p-6">
          <div className="card p-5">
            <div className="text-sm font-semibold text-muted">Today at The Brew House</div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[['₹18.4k', 'Revenue'], ['62%', 'Repeat'], ['48', 'Orders']].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-canvas p-3"><div className="text-xl font-extrabold">{v}</div><div className="text-xs text-muted">{l}</div></div>
              ))}
            </div>
            <div className="mt-4 flex h-24 items-end gap-1.5">
              {[30, 45, 38, 60, 52, 75, 68, 90, 82, 100].map((h, i) => <div key={i} className="flex-1 rounded-t-md bg-brand-500/80" style={{ height: `${h}%` }} />)}
            </div>
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Powerful features for lasting relationships</h2>
          <ul className="mt-5 space-y-3">
            {['Menu with separate dine-in & online pricing', 'Your own GST rate, service charge, packaging & delivery fees', 'Live order board for kitchen & counter', 'Coins, stamp cards & targeted campaigns', 'Customer insights: visits, spend, tier'].map((t) => (
              <li key={t} className="flex items-start gap-3 text-sm"><span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full bg-brand-500 text-white"><Check size={13} /></span>{t}</li>
            ))}
          </ul>
          <Link to="/signup?role=restaurant"><Button className="mt-6" iconRight={ArrowRight}>List your restaurant</Button></Link>
        </div>
      </section>

      {/* Demo accounts */}
      <section id="demo" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="rounded-3xl bg-ink p-6 text-white sm:p-10">
          <h2 className="text-2xl font-extrabold">Explore the full demo</h2>
          <p className="mt-1 text-gray-400">Everything runs on dummy data in your browser. Password for all accounts: <b className="text-white">demo123</b></p>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              ['Customer', 'brunda@repeato.app', 'Order, pay & earn rewards'],
              ['Restaurant owner', 'owner@brewhouse.in', 'Menu, GST, orders, campaigns'],
              ['Admin', 'admin@repeato.app', 'Manage & audit everything'],
            ].map(([r, e, d]) => (
              <Link key={r} to={`/login?demo=${encodeURIComponent(e)}`} className="rounded-2xl bg-white/5 p-5 hover:bg-white/10">
                <div className="text-sm text-brand-400 font-semibold">{r}</div>
                <div className="mt-1 font-bold">{e}</div>
                <div className="text-sm text-gray-400">{d}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
