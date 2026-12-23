import { Link } from 'react-router-dom';
import { ArrowRight, ArrowDown, BarChart3, TrendingUp, Check, Coins, Store, Menu } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button, Logo } from '../../components/ui/index.jsx';
import DeferredVideo from '../../components/DeferredVideo.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { HOME_FOR, PUBLIC_SECTION_LINKS, scrollToPublicSection } from '../../lib/navigation.js';
import heroVideo from '../../../assets/hero video.webm';
import promoVideo from '../../../assets/video.webm';
import restaurantSectionBackground from '../../../assets/For_restraunt_bg.webp';
import howLoopBackground from '../../../assets/how_it_works_bg.webp';
import whyChooseBackground from '../../../assets/why_choose_bg.webp';
import campaignsVideo from '../../../assets/Why choose Repeato/Repeato_Engaging_Campaigns.webm';
import rewardsVideo from '../../../assets/Why choose Repeato/Repeato_Reward_Every_Order.webm';
import insightsVideo from '../../../assets/Why choose Repeato/Repeato_Real_Time_Insights.webm';
import growthVideo from '../../../assets/Why choose Repeato/Repeato_Grow_Revenue.webm';
import './HowSection.css';

const primaryNavigationLinks = PUBLIC_SECTION_LINKS.filter((section) => section.id !== 'demo');
const Footer = lazy(() => import('../../components/Footer.jsx'));
const TravelStorySection = lazy(() => import('../../components/TravelStorySection.jsx'));

function LoopStepSlideshow({ images }) {
  const slideshowRef = useRef(null);
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let intervalId;
    let isVisible = false;
    const stop = () => {
      window.clearInterval(intervalId);
      intervalId = undefined;
    };
    const updatePlayback = () => {
      if (isVisible && !document.hidden && !intervalId) {
        intervalId = window.setInterval(() => {
          setSlideIndex((index) => (index + 1) % images.length);
        }, 2000);
      } else if (!isVisible || document.hidden) {
        stop();
      }
    };
    const handleVisibilityChange = () => updatePlayback();
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
        isVisible = entry.isIntersecting;
        updatePlayback();
      }, { rootMargin: '200px 0px' })
      : null;

    if (observer) {
      observer.observe(slideshowRef.current);
    } else {
      isVisible = true;
      updatePlayback();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [images.length]);

  const previousSlideIndex = (slideIndex - 1 + images.length) % images.length;
  const nextSlideIndex = (slideIndex + 1) % images.length;

  return (
    <div ref={slideshowRef} aria-hidden="true" className="how-step-slideshow relative mt-8 aspect-[16/10] overflow-hidden rounded-2xl bg-orange-50">
      {images.map((image, imageIndex) => (
        (imageIndex === slideIndex || imageIndex === previousSlideIndex || imageIndex === nextSlideIndex) && (
          <img
            key={image}
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${imageIndex === slideIndex ? 'opacity-100' : 'opacity-0'}`}
          />
        )
      ))}
    </div>
  );
}

const restaurantFeatures = [
  [Store, 'Your own menu, takeaway pricing and restaurant photos'],
  [Check, 'Your own GST rate and packaging charges'],
  [BarChart3, 'Live takeaway order board for the kitchen and counter'],
  [Coins, 'Coins, stamp cards and targeted campaigns'],
  [TrendingUp, 'Customer insights across visits, spend and tiers'],
];
const revenueBars = [38, 54, 46, 67, 59, 82, 100];
const loopSteps = [
  ['Pick Your Cafe', 'Choose the places you visit and start collecting rewards.'],
  ['Order Takeaway', 'Choose from the menu and collect your order at the counter.'],
  ['Pay & Earn', 'Pay in cash when you pick up your order. Every order earns coins.'],
  ['Come Back', 'Redeem coins and stamps on your next visit.'],
];
const loopImageModules = import.meta.glob('../../../assets/How the Loop Works/**/*.webp', { eager: true, import: 'default' });
const getLoopStepImages = (folder) => Object.entries(loopImageModules)
  .filter(([path]) => path.includes(`/How the Loop Works/${folder}/`))
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([, image]) => image);
const loopStepImages = [
  getLoopStepImages('Pick Your Cafe'),
  getLoopStepImages('Order Takeaway'),
  getLoopStepImages('Pay & Earn'),
  getLoopStepImages('Come Back'),
];
const loopSlideCount = loopStepImages[0].length;

export default function Landing() {
  const { currentUser, authStatus } = useStore();
  const [mobileNav, setMobileNav] = useState(false);
  const [compactHero, setCompactHero] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const cta = currentUser ? HOME_FOR[currentUser.role] : authStatus === 'checking' ? '/app' : '/signup';
  const ctaLabel = currentUser || authStatus === 'checking' ? 'Open app' : 'Get Started';

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => setCompactHero(media.matches);
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  return (
    <div className="app-page-backdrop">
      <header id="top" className="absolute inset-x-0 top-0 z-20 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] text-white sm:px-6 md:pt-4 lg:px-8">
        <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between rounded-2xl border border-white/15 bg-black/35 px-3 shadow-lg shadow-black/10 backdrop-blur-xl sm:h-16 sm:px-6">
          <Logo dark className="shrink-0" />
          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
            {primaryNavigationLinks.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded-xl px-3 py-2 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
                onClick={(event) => {
                  event.preventDefault();
                  scrollToPublicSection(section.id);
                }}
              >
                {section.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            <Link to="/login"><Button variant="outline" className="!bg-transparent !text-white border-white/30 hover:!bg-white/10">Login</Button></Link>
            <Link to={cta}><Button>{ctaLabel}</Button></Link>
          </div>
          <button
            type="button"
            className="ml-auto grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20 md:hidden"
            onClick={() => setMobileNav((v) => !v)}
            aria-label="Menu"
            aria-expanded={mobileNav}
            aria-controls="mobile-landing-nav"
          >
            <Menu size={20} />
          </button>
        </div>
        {mobileNav && (
          <div id="mobile-landing-nav" className="mx-auto mt-2 flex max-w-7xl flex-col gap-2 rounded-2xl border border-white/15 bg-black/90 p-3 shadow-xl backdrop-blur-xl md:hidden">
            {primaryNavigationLinks.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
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
              <Button className="w-full">{ctaLabel}</Button>
            </Link>
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="relative isolate flex aspect-video w-full items-center overflow-hidden bg-gradient-to-br from-ink via-[#222] to-brand-700 px-6 text-white md:aspect-auto md:min-h-screen md:px-4 md:py-20">
          <DeferredVideo
            className="absolute inset-0 z-0 h-full w-full object-contain md:object-cover"
            src={heroVideo}
            poster={howLoopBackground}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            loadOnMobile
            aria-hidden="true"
            tabIndex={-1}
          />
          <div className="absolute inset-0 z-10 bg-gradient-to-r from-black/45 via-black/25 to-black/10" />
        </section>

      {/* Why */}
      <section id="features" className="relative isolate overflow-hidden py-16">
        {!compactHero && (
          <img
            src={whyChooseBackground}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
        )}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-white/35" />
        <div className="relative mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">Why choose Repeato?</h2>
          <p className="mt-2 text-center text-muted">A complete loyalty, ordering and retention platform for modern food businesses.</p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Engaging campaigns', 'Offers, double-coin days, win-back and birthday rewards.', campaignsVideo],
              ['Reward every order', 'Coins, stamp cards, scratch cards and cashback.', rewardsVideo],
              ['Real-time insights', 'Revenue, repeat rate and campaign ROI at a glance.', insightsVideo],
              ['Grow revenue', 'Customers come back 2.4× more often.', growthVideo],
            ].map(([title, description, video]) => (
              <article key={title} className="card overflow-hidden text-center">
                {!compactHero && (
                  <DeferredVideo
                    className="block aspect-video w-full bg-ink object-cover"
                    src={video}
                    autoPlay
                    muted
                    loop
                    playsInline
                    disablePictureInPicture
                    controlsList="nopic"
                    aria-hidden="true"
                    tabIndex={-1}
                  />
                )}
                <div className="p-5">
                  <h3 className="font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-muted">{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How */}
      <section id="how" className="how-loop-section relative isolate overflow-hidden bg-gradient-to-br from-white via-orange-50/50 to-white pb-10 pt-16 sm:pt-20">
        {!compactHero && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: `url(${howLoopBackground})` }} />}
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-12 h-72 w-72 rounded-full bg-orange-100/70 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full bg-rose-100/60 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-100 bg-white/80 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-700 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-orange-500 to-red-500" />
              Simple Process
            </span>
            <h2 className="mt-4 font-logo text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              How the <span className="bg-gradient-to-r from-orange-500 via-brand-500 to-red-500 bg-clip-text text-transparent">Loop</span> Works
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-gray-600 sm:text-base">
              Four simple steps that make every order more rewarding.
            </p>
          </div>

          <div className="mt-10 grid gap-x-8 gap-y-8 md:grid-cols-2 md:gap-y-10 lg:grid-cols-4 lg:gap-x-5 lg:gap-y-0">
            {loopSteps.map(([title, description], index) => {
              const connectorPosition = index === 1
                ? 'md:-bottom-10 lg:bottom-auto lg:left-auto lg:right-[-1.375rem] lg:top-1/2 lg:translate-x-1/2 lg:-translate-y-1/2'
                : 'md:bottom-auto md:left-auto md:right-[-1.375rem] md:top-1/2 md:translate-x-1/2 md:-translate-y-1/2';

              return (
                <article key={title} className="card how-step-card group relative min-h-[230px] rounded-3xl border border-orange-100/80 bg-gradient-to-br from-orange-100/80 via-white to-rose-100/70 p-px shadow-[0_16px_40px_-28px_rgba(234,88,12,0.42)] transition duration-300 hover:-translate-y-1.5 hover:border-orange-200 hover:shadow-[0_24px_50px_-28px_rgba(234,88,12,0.5)]">
                  <div className="relative h-full rounded-[calc(1.5rem-1px)] bg-white/95 p-5 sm:p-6">
                    <span aria-hidden="true" className="absolute right-5 top-4 bg-gradient-to-br from-orange-500 to-red-500 bg-clip-text text-3xl font-extrabold leading-none text-transparent">
                      0{index + 1}
                    </span>
                    <LoopStepSlideshow images={loopStepImages[index]} />
                    <h3 className="mt-4 font-logo text-lg font-bold tracking-tight text-ink sm:text-xl">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{description}</p>
                  </div>

                  {index < loopSteps.length - 1 && (
                    <span aria-hidden="true" className={`how-step-connector absolute -bottom-8 left-1/2 z-10 -translate-x-1/2 text-brand-500 ${connectorPosition}`}>
                      <ArrowRight className={`how-loop-arrow-right hidden h-5 w-5 ${index === 1 ? 'lg:block' : 'md:block'}`} strokeWidth={2.5} />
                      <ArrowDown className={`how-loop-arrow-down h-5 w-5 ${index === 1 ? 'md:block lg:hidden' : 'md:hidden'}`} strokeWidth={2.5} />
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {!compactHero && (
        <section className="w-full bg-[#171717]">
          <DeferredVideo
            className="block h-auto aspect-video w-full object-contain"
            src={promoVideo}
            autoPlay
            muted
            loop
            playsInline
            disablePictureInPicture
            controlsList="nopic"
            aria-label="Repeato promotional video"
          />
        </section>
      )}

      {/* Restaurants */}
      <section id="restaurants" className="restaurant-features-section relative isolate overflow-hidden bg-gradient-to-br from-white via-white to-orange-50/70 pb-16 pt-4 sm:pb-20">
        {!compactHero && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-45" style={{ backgroundImage: `url(${restaurantSectionBackground})` }} />}
        <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-24 h-96 w-96 rounded-full bg-orange-100/70 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-rose-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 md:grid-cols-2 md:gap-8 lg:gap-14 lg:px-8">
          <div className="relative rounded-[2rem] border border-orange-100/80 bg-white/90 p-4 shadow-[0_24px_70px_-38px_rgba(234,88,12,0.45)] backdrop-blur sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-orange-100 to-rose-100 text-brand-600">
                  <BarChart3 size={21} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">Analytics overview</p>
                  <p className="mt-0.5 truncate text-xs text-muted">Your restaurant</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1.5 text-[10px] font-semibold text-brand-700 sm:text-xs">Last 30 days</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Revenue', '₹18.4k', '+12.8%'],
                ['Repeat customers', '62%', '+8.2%'],
                ['Total orders', '48', '+12.4%'],
              ].map(([label, value, change]) => (
                <div key={label} className="min-w-0 rounded-2xl border border-orange-100/70 bg-gradient-to-br from-white to-orange-50/70 p-3 sm:p-3.5">
                  <p className="truncate text-[11px] font-medium text-muted sm:text-xs">{label}</p>
                  <p className="mt-1.5 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">{value}</p>
                  <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-600 sm:text-[11px]">
                    <TrendingUp size={12} /> {change}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-orange-100/70 bg-white p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-ink">Revenue trends</h3>
                  <p className="mt-1 text-xs text-muted">Sales performance across the week</p>
                </div>
                <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[10px] font-semibold text-brand-700 sm:text-xs">This week</span>
              </div>
              <div role="img" aria-label="Revenue chart for Monday through Sunday" className="mt-5 flex h-36 items-end gap-2 sm:h-44 sm:gap-3">
                {revenueBars.map((height, index) => (
                  <div key={index} className="feature-chart-bar min-w-0 flex-1 rounded-t-lg bg-gradient-to-t from-orange-500 via-brand-500 to-rose-400 shadow-sm shadow-orange-500/15 transition duration-200 hover:saturate-150" style={{ height: `${height}%`, animationDelay: `${index * 55}ms` }} />
                ))}
              </div>
              <div aria-hidden="true" className="mt-2 flex justify-between text-[10px] font-medium uppercase tracking-wide text-gray-400 sm:text-[11px]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day}>{day}</span>)}
              </div>
            </div>
          </div>

          <div className="md:py-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Built for restaurant growth</p>
            <h2 className="mt-3 font-logo text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">
              Powerful features for
              <span className="mt-1 block bg-gradient-to-r from-orange-500 via-brand-500 to-red-500 bg-clip-text text-transparent">lasting relationships</span>
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
              Turn every visit into a reason to come back with tools designed for your team and your regulars.
            </p>
            <ul className="mt-6 space-y-3">
              {restaurantFeatures.map(([Icon, text]) => (
                <li key={text} className="flex items-center gap-3 rounded-2xl border border-orange-100/80 bg-white/80 p-3 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:transform-none">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-orange-100 to-rose-100 text-brand-600">
                    <Icon size={19} strokeWidth={2.2} />
                  </span>
                  <span className="text-sm font-medium leading-relaxed text-gray-700">{text}</span>
                </li>
              ))}
            </ul>
            <Link to="/signup?role=restaurant">
              <Button className="mt-7 !rounded-2xl !bg-brand-500 bg-gradient-to-r from-orange-500 via-brand-500 to-red-500 !px-6 !py-3 !text-white !shadow-lg !shadow-orange-500/25 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red-500/25 motion-reduce:transition-none motion-reduce:hover:transform-none" iconRight={ArrowRight}>
                List your restaurant
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <TravelStorySection />
      </Suspense>

      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}
