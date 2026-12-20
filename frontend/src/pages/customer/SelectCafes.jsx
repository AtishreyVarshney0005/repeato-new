import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Check, ArrowRight, Star, Coffee, MapPin, UtensilsCrossed, ChefHat } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import burgerImage from '../../../assets/story-burger.webp';
import grillImage from '../../../assets/story-grill.webp';
import pizzaImage from '../../../assets/story-pizza.webp';
import saladImage from '../../../assets/story-salad.webp';
import sandwichImage from '../../../assets/story-sandwich.webp';

const COVER_IMAGES = {
  r1: sandwichImage,
  r2: grillImage,
  r3: saladImage,
  r4: pizzaImage,
  r5: burgerImage,
  r6: saladImage,
};

export default function SelectCafes() {
  const { currentUser, db, refreshActiveRestaurants, updateUser } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [selected, setSelected] = useState(currentUser.myRestaurants || []);

  useEffect(() => {
    let active = true;
    refreshActiveRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshActiveRestaurants, toast]);

  const list = db.restaurants.filter((r) => r.status === 'active')
    .filter((r) => type === 'All' || r.type === type)
    .filter((r) => `${r.name} ${r.cuisine} ${r.area}`.toLowerCase().includes(q.toLowerCase()));
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const save = () => {
    updateUser(currentUser.id, { myRestaurants: selected, onboarded: true });
    toast(`${selected.length} place${selected.length === 1 ? '' : 's'} saved to your list`);
    nav('/app');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#faf7f3] px-4 pb-32 pt-7 sm:px-6 sm:pt-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-36 -top-40 h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,rgba(255,222,190,0.42),transparent_68%)]" />
        <div className="absolute -right-36 -top-36 h-[34rem] w-[34rem] rounded-full border-[4.5rem] border-orange-100/35" />
        <div className="absolute -bottom-44 -left-20 h-80 w-[120%] -rotate-3 rounded-[50%] bg-gradient-to-r from-orange-100/60 via-white/20 to-orange-50/40" />
        <ChefHat className="absolute right-[5%] top-32 h-14 w-14 rotate-12 text-orange-300/40" strokeWidth={1.2} />
        <UtensilsCrossed className="absolute bottom-28 left-[4%] h-16 w-16 -rotate-12 text-orange-300/30" strokeWidth={1} />
      </div>

      <div className="relative mx-auto max-w-5xl">
        <div className="mx-auto flex max-w-md items-center justify-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-orange-300" />
          <span className="rounded-full bg-gradient-to-r from-brand-500 to-orange-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-orange-500/20">Step 1 of 1</span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-orange-300" />
        </div>

        <header className="mx-auto mt-5 max-w-4xl text-center">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#191715] sm:text-4xl">
            Where have you been <span className="text-brand-500">eating?</span>
          </h1>
          <p className="mx-auto mt-2 max-w-3xl text-sm leading-6 text-gray-600 sm:text-base">
            Pick the cafes &amp; restaurants you visit. We&apos;ll keep your coins, stamps and offers for each one.
          </p>
        </header>

        <div className="mx-auto mt-5 max-w-4xl">
          <label className="relative block">
            <Search size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              aria-label="Search cafes and restaurants"
              className="h-12 w-full rounded-full border border-white bg-white/90 pl-11 pr-4 text-sm shadow-[0_8px_24px_rgba(54,39,26,0.08)] outline-none transition placeholder:text-gray-400 focus:border-orange-200 focus:ring-4 focus:ring-orange-100/70"
              placeholder="Search by name, cuisine or area..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {['All', 'Cafe', 'Restaurant'].map((filter) => {
              const active = type === filter;
              const Icon = filter === 'Cafe' ? Coffee : filter === 'Restaurant' ? UtensilsCrossed : null;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType(filter)}
                  className={cx(
                    'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition',
                    active
                      ? 'border-[#171513] bg-[#171513] text-white shadow-md shadow-black/10'
                      : 'border-white bg-white/85 text-gray-700 hover:border-orange-200 hover:bg-white',
                  )}
                >
                  {Icon && <Icon size={15} />}
                  {filter === 'All' ? 'All' : `${filter}s`}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((restaurant) => {
            const on = selected.includes(restaurant.id);
            return (
              <button
                key={restaurant.id}
                type="button"
                aria-pressed={on}
                aria-label={`${on ? 'Remove' : 'Select'} ${restaurant.name}`}
                onClick={() => toggle(restaurant.id)}
                className={cx(
                  'group relative overflow-hidden rounded-[20px] border bg-white text-left shadow-[0_8px_22px_rgba(46,34,23,0.08)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(46,34,23,0.14)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500',
                  on ? 'border-brand-500 ring-2 ring-brand-400/60' : 'border-white',
                )}
              >
                <div className="relative overflow-hidden">
                  <Cover
                    restaurant={restaurant}
                    fallbackImage={COVER_IMAGES[restaurant.id]}
                    className="h-36 transition duration-300 group-hover:scale-[1.03] sm:h-32"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/5" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-black/25 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-sm">
                    {restaurant.type === 'Cafe' ? 'Cafe' : 'Restaurant'}
                  </span>
                  <span className={cx(
                    'absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full shadow-md transition',
                    on ? 'bg-brand-500 text-white' : 'bg-white text-brand-600 group-hover:scale-105',
                  )}>
                    {on ? <Check size={18} strokeWidth={2.5} /> : <ArrowRight size={18} />}
                  </span>
                </div>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 truncate text-sm font-bold leading-tight text-[#191715] sm:text-base">{restaurant.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-orange-50 px-2 py-1 text-xs font-bold text-gray-800">
                      <Star size={12} className="text-brand-500" fill="currentColor" /> {restaurant.rating}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                    <MapPin size={13} className="shrink-0 text-brand-500" />
                    <span className="truncate">{restaurant.area}</span>
                    <span className="mx-0.5 text-gray-300">·</span>
                    <span className="truncate">{restaurant.cuisine}</span>
                  </div>
                </div>
              </button>
            );
          })}
          {!list.length && (
            <div className="col-span-full rounded-2xl border border-white bg-white/80 px-5 py-12 text-center shadow-sm">
              <Search className="mx-auto h-8 w-8 text-orange-300" />
              <p className="mt-3 font-semibold text-gray-800">No places found</p>
              <p className="mt-1 text-sm text-gray-500">Try another name, cuisine or area.</p>
            </div>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 rounded-[22px] border border-white/90 bg-white/90 px-4 py-3 shadow-[0_-8px_32px_rgba(45,34,23,0.1)] backdrop-blur-xl sm:px-7">
          <span className="text-sm font-medium text-gray-700"><b className="text-base text-[#191715]">{selected.length}</b> {selected.length === 1 ? 'place' : 'places'} selected</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="text-gray-600 hover:bg-gray-100" onClick={() => { updateUser(currentUser.id, { onboarded: true }); nav('/app'); }}>Skip</Button>
            <Button className="rounded-full !px-6 shadow-lg shadow-orange-500/20" onClick={save} disabled={!selected.length} iconRight={ArrowRight}>Continue</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
