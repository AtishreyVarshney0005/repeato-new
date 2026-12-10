import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/index.jsx';

export default function AuthShell({ children }) {
  return (
    <div className="min-h-screen bg-canvas md:p-6 md:flex md:items-center md:justify-center">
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
