import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, Gift, BarChart3, TrendingUp, Check, Coins, Repeat, Store, Menu } from 'lucide-react';
import { useState } from 'react';
import { Button, Logo } from '../../components/ui/index.jsx';
import Footer from '../../components/Footer.jsx';
import TravelStorySection from '../../components/TravelStorySection.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { HOME_FOR, PUBLIC_SECTION_LINKS, scrollToPublicSection } from '../../lib/navigation.js';

const primaryNavigationLinks = PUBLIC_SECTION_LINKS.filter((section) => section.id !== 'demo');

export default function Landing() {
  const { currentUser } = useStore();
  const [mobileNav, setMobileNav] = useState(false);
  const cta = currentUser ? HOME_FOR[currentUser.role] : '/signup';

  return (
    <div className="bg-white">
      <header id="top" className="relative z-20 bg-ink text-white">
        <div className="mx-auto flex h-20 max-w-6xl items-center px-2">
          <Logo dark />
          <nav className="ml-10 hidden md:flex gap-7 text-sm text-gray-300">
            {primaryNavigationLinks.map((section) => (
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
        </div>
        {mobileNav && (
          <div id="mobile-landing-nav" className="relative mx-4 mb-4 flex flex-col gap-2 rounded-2xl bg-white/10 p-3 sm:hidden">
            {primaryNavigationLinks.map((section) => (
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
      </header>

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
              [Store, '1. Pick your cafe', 'Choose the places you visit and start collecting rewards.'],
              [Store, '2. Order takeaway', 'Choose from the menu and collect your order at the counter.'],
              [Coins, '3. Pay & earn', 'Pay in cash when you pick up your order. Every order earns coins.'],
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
            {['Your own menu, takeaway pricing and restaurant photos', 'Your own GST rate and packaging charges', 'Live takeaway order board for the kitchen & counter', 'Coins, stamp cards & targeted campaigns', 'Customer insights: visits, spend, tier'].map((t) => (
              <li key={t} className="flex items-start gap-3 text-sm"><span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full bg-brand-500 text-white"><Check size={13} /></span>{t}</li>
            ))}
          </ul>
          <Link to="/signup?role=restaurant"><Button className="mt-6" iconRight={ArrowRight}>List your restaurant</Button></Link>
        </div>
      </section>

      <TravelStorySection />

      <Footer />
    </div>
  );
}
