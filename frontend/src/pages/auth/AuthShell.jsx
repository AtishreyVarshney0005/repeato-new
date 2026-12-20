import { Link } from 'react-router-dom';
import { Coins, Repeat, TrendingUp } from 'lucide-react';
import { Logo } from '../../components/ui/index.jsx';
import restaurantImage from '../../../assets/story-burger.webp';
import restaurantSignupBackground from '../../../assets/For_restraunt_bg.webp';
import './AuthShell.css';

function LoginAuthShell({ children, restaurantMode }) {
  const loyaltyStats = [
    [Coins, '+60', 'coins / order'],
    [Repeat, '5/5', 'stamp card'],
    [TrendingUp, '5%', 'cashback'],
  ];
  return (
    <div className="login-auth-shell relative isolate flex min-h-screen items-center justify-center overflow-hidden p-0 md:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -left-28 top-[22%] hidden h-64 w-64 rounded-full bg-gradient-to-br from-orange-400 to-red-500 opacity-90 md:block" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 md:h-80 md:w-80" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-12 h-64 w-64 rounded-full border-[22px] border-orange-300/50" />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl overflow-hidden bg-white shadow-[0_32px_100px_-44px_rgba(234,88,12,0.5)] md:min-h-[640px] md:grid-cols-2 md:rounded-[2rem]">
        <div className="flex flex-col px-6 py-8 sm:px-10 md:px-8 lg:px-14">
          <Link to="/"><Logo /></Link>
          <div className="flex flex-1 flex-col justify-center py-8">{children}</div>
        </div>
        <div className="relative hidden min-h-[640px] overflow-hidden bg-ink text-white md:flex md:flex-col">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${restaurantImage})`, backgroundPosition: 'center 62%' }} />
          <div className={`absolute inset-0 ${restaurantMode ? 'bg-gradient-to-b from-black/45 via-black/20 to-black/65' : 'bg-gradient-to-b from-black/55 via-black/25 to-black/35'}`} />
          <div aria-hidden="true" className={`absolute -right-32 -top-28 h-80 w-80 rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-red-600 ${restaurantMode ? 'opacity-35' : ''}`} />
          <div aria-hidden="true" className={`absolute -bottom-24 -left-10 h-56 w-[140%] rotate-[-12deg] rounded-[50%] bg-gradient-to-r from-amber-400 via-orange-500 to-red-600 ${restaurantMode ? 'opacity-35' : ''}`} />

          <div className="relative z-10 flex flex-1 flex-col justify-between gap-6 p-8 lg:p-12">
            <div>
              {restaurantMode ? (
                <>
                  <h2 className="font-logo text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
                    Loyalty
                    <span className="block bg-gradient-to-r from-amber-300 via-orange-400 to-red-400 bg-clip-text text-transparent">that lasts!</span>
                  </h2>
                  <p className="mt-3 text-lg font-semibold text-white/90">Engage. Reward. Grow.</p>
                </>
              ) : (
                <>
                  <h2 className="font-logo text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
                    Loyalty
                    <span className="block bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 bg-clip-text text-transparent">that lasts!</span>
                  </h2>
                  <p className="mt-3 text-lg font-semibold text-white/90">Engage. Reward. Grow.</p>
                </>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center sm:gap-3">
              {loyaltyStats.map(([Icon, value, label]) => (
                <div key={label} className={`rounded-2xl ${restaurantMode ? 'border-white/15' : 'border-white/10'} border bg-black/35 px-2 py-3.5 text-xs text-white/90 backdrop-blur-sm`}>
                  <Icon className="mx-auto mb-1.5 h-5 w-5 text-amber-200" />
                  <b className="block text-lg leading-tight text-white">{value}</b>
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SignupAuthShell({ children, restaurantMode }) {
  const loyaltyStats = [
    [Coins, '+60', 'coins / order'],
    [Repeat, '5/5', 'stamp card'],
    [TrendingUp, '5%', 'cashback'],
  ];

  return (
    <div className="restaurant-signup-shell relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#fff8f1] p-0 md:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${restaurantSignupBackground})` }} />
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl overflow-hidden bg-white shadow-[0_32px_100px_-44px_rgba(234,88,12,0.5)] md:min-h-[690px] md:grid-cols-2 md:rounded-[2.25rem]">
        <div className={`flex min-w-0 flex-col px-6 sm:px-10 md:px-10 lg:px-16 ${restaurantMode ? 'py-8' : 'py-6'}`}>
          <Link to="/"><Logo /></Link>
          <div className={`flex flex-1 flex-col justify-center ${restaurantMode ? 'py-8' : 'py-6'}`}>{children}</div>
        </div>
        <div className="relative hidden min-h-[690px] overflow-hidden bg-ink text-white md:flex md:flex-col">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${restaurantImage})`, backgroundPosition: 'center 62%' }} />
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/65" />
          <div aria-hidden="true" className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-red-600 opacity-80" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-20 h-56 w-[140%] rotate-[-12deg] rounded-[50%] bg-gradient-to-r from-amber-400 via-orange-500 to-red-600 opacity-80" />

          <div className="relative z-10 flex flex-1 flex-col justify-between gap-5 p-8 lg:p-12">
            <div>
              <h2 className="font-logo text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
                Loyalty
                <span className="block bg-gradient-to-r from-amber-300 via-orange-400 to-red-400 bg-clip-text text-transparent">that lasts!</span>
              </h2>
              <p className="mt-3 text-lg font-semibold text-white/90">Engage. Reward. Grow.</p>
            </div>

            <div aria-hidden="true" className="relative flex flex-1 items-center justify-center py-4">
              <Coins className="absolute left-[18%] top-5 h-11 w-11 rotate-[-12deg] text-amber-300 drop-shadow-lg" />
              <Coins className="absolute right-[18%] top-8 h-10 w-10 rotate-[12deg] text-amber-200 drop-shadow-lg" />
              <Coins className="absolute bottom-8 left-[38%] h-9 w-9 rotate-[8deg] text-orange-300 drop-shadow-lg" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center sm:gap-3">
              {loyaltyStats.map(([Icon, value, label]) => (
                <div key={label} className="rounded-2xl border border-white/20 bg-black/35 px-2 py-3.5 text-xs text-white/90 backdrop-blur-sm">
                  <Icon className="mx-auto mb-1.5 h-5 w-5 text-amber-200" />
                  <b className="block text-lg leading-tight text-white">{value}</b>
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminLoginAuthShell({ children }) {
  const loyaltyStats = [
    ['+60', 'coins / order'],
    ['5/5', 'stamp card'],
    ['5%', 'cashback'],
  ];

  return (
    <div className="app-page-backdrop relative isolate flex min-h-screen items-start justify-center overflow-hidden md:items-center md:p-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: `url(${restaurantSignupBackground})` }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-white/25" />
      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl overflow-hidden bg-white shadow-[0_32px_100px_-44px_rgba(234,88,12,0.5)] md:min-h-[640px] md:grid-cols-2 md:rounded-[2rem]">
        <div className="flex flex-col px-6 py-7 sm:px-10 md:px-8 lg:px-12">
          <Link to="/"><Logo /></Link>
          <div className="flex flex-1 flex-col justify-center py-8">{children}</div>
        </div>
        <div className="relative flex min-h-[380px] flex-col overflow-hidden bg-[#17110f] text-white md:min-h-[640px]">
          <img src={restaurantImage} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_58%]" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-black/85 via-black/35 to-orange-500/55" />
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gradient-to-br from-amber-300 via-orange-500 to-orange-600 opacity-90" />
          <div aria-hidden="true" className="absolute -bottom-24 -left-12 h-52 w-[140%] rotate-[-10deg] rounded-[50%] bg-gradient-to-r from-amber-400 via-orange-500 to-orange-600" />

          <div className="relative z-10 flex flex-1 flex-col justify-between gap-6 p-7 sm:p-10 lg:p-12">
            <div>
              <h2 className="font-logo text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Loyalty
                <span className="block bg-gradient-to-r from-amber-300 via-orange-400 to-red-400 bg-clip-text text-transparent">that lasts!</span>
              </h2>
              <p className="mt-3 text-lg font-semibold text-white/90">Engage. Reward. Grow.</p>
              <div aria-hidden="true" className="mt-3 h-1 w-36 -rotate-2 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-transparent" />
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center sm:gap-3">
              {loyaltyStats.map(([value, label]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-black/35 px-2 py-3.5 text-xs text-white/90 backdrop-blur-sm">
                  <b className="block text-lg leading-tight text-white">{value}</b>
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthShell({ children, variant = 'default' }) {
  if (variant === 'admin-login') return <AdminLoginAuthShell>{children}</AdminLoginAuthShell>;
  if (variant === 'login') return <LoginAuthShell>{children}</LoginAuthShell>;
  if (variant === 'restaurant-login') return <LoginAuthShell restaurantMode>{children}</LoginAuthShell>;
  if (variant === 'restaurant-signup') return <SignupAuthShell restaurantMode>{children}</SignupAuthShell>;
  if (variant === 'customer-signup') return <SignupAuthShell>{children}</SignupAuthShell>;

  return (
    <div className="app-page-backdrop min-h-screen md:p-6 md:flex md:items-center md:justify-center">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden bg-white md:rounded-3xl md:shadow-card md:grid-cols-2 min-h-screen md:min-h-[640px]">
        <div className="flex flex-col px-6 py-8 sm:px-10">
          <Link to="/"><Logo /></Link>
          <div className="flex flex-1 flex-col justify-center py-8">{children}</div>
        </div>
        <div className="relative hidden md:flex flex-col overflow-hidden bg-ink p-10 text-white">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-500" />
          <div className="absolute -bottom-20 -left-10 h-64 w-[140%] rotate-[-18deg] bg-brand-500/90" />
          <div className="relative">
            <h2 className="text-4xl font-extrabold leading-tight text-brand-500">Loyalty<br />that lasts!</h2>
            <p className="mt-2 font-semibold">Engage. Reward. Grow.</p>
          </div>
          <div className="relative mt-auto mb-10 text-center text-[120px] leading-none drop-shadow-2xl">🎁</div>
          <div className="relative grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-black/30 p-2"><b className="block text-lg">+60</b>coins / order</div>
            <div className="rounded-xl bg-black/30 p-2"><b className="block text-lg">5/5</b>stamp card</div>
            <div className="rounded-xl bg-black/30 p-2"><b className="block text-lg">5%</b>cashback</div>
          </div>
        </div>
      </div>
    </div>
  );
}
