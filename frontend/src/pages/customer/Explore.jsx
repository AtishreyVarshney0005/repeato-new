import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Heart, Coffee, UtensilsCrossed, SlidersHorizontal, Clock, Star, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { cx, EmptyState } from '../../components/ui/index.jsx';
import { Cover } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import pizzaImage from '../../../assets/story-pizza.webp';

export default function Explore() {
  const { db, currentUser, refreshActiveRestaurants, updateUser } = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [type, setType] = useState('All');
  const [sort, setSort] = useState('rating');

  useEffect(() => {
    let active = true;
    refreshActiveRestaurants().then((result) => {
      if (active && result.error) toast(result.error, 'error');
    });
    return () => { active = false; };
  }, [refreshActiveRestaurants, toast]);

  const list = db.restaurants
    .filter((r) => (!currentUser?.apiManaged || r.apiManaged))
    .filter((r) => r.status === 'active')
    .filter((r) => type === 'All' || r.type === type)
    .filter((r) => `${r.name} ${r.cuisine} ${r.area}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (sort === 'rating' ? b.rating - a.rating : a.costForTwo - b.costForTwo));

  const toggleFav = (id) => {
    const mine = currentUser.myRestaurants || [];
    const on = mine.includes(id);
    updateUser(currentUser.id, { myRestaurants: on ? mine.filter((x) => x !== id) : [...mine, id] });
    toast(on ? 'Removed from your cafes' : 'Added to your cafes');
  };

  return (
    <div className="min-h-screen">
      <section data-parallax-section className="relative isolate overflow-hidden bg-gradient-to-br from-[#fffaf6] via-[#fff5eb] to-[#ffeddc]">
        <div aria-hidden="true" className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-orange-300/35 blur-3xl" />
        <div aria-hidden="true" className="absolute -left-24 bottom-[-8rem] h-72 w-72 rounded-full bg-amber-200/30 blur-3xl" />
        <div aria-hidden="true" className="absolute left-[54%] top-2 hidden h-16 w-20 opacity-50 sm:block" style={{ backgroundImage: 'radial-gradient(circle, rgba(249, 115, 22, .45) 1.5px, transparent 1.5px)', backgroundSize: '12px 12px' }} />
        <div aria-hidden="true" className="pointer-events-none absolute right-0 top-0 hidden h-full w-[38%] overflow-hidden rounded-bl-[45%] sm:block">
          <img data-food-parallax src={pizzaImage} alt="" className="h-full w-full object-cover opacity-60 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f1] via-[#fff8f1]/35 to-transparent" />
        </div>

        <div className="relative mx-auto w-full max-w-none px-4 pb-5 pt-6 sm:pb-6 sm:pt-7">
          <span aria-hidden="true" data-floating-food className="pointer-events-none absolute right-[42%] top-8 hidden text-3xl opacity-30 sm:block">🍋</span>
          <div className="relative z-10 flex min-h-[76px] items-center justify-between gap-4 sm:min-h-[100px]">
            <div data-scroll-reveal className="min-w-0">
              <h1 className="text-4xl font-extrabold tracking-tight text-[#171513] sm:text-5xl">Explore</h1>
              <span aria-hidden="true" className="mt-1 block h-1 w-12 rounded-full bg-brand-500" />
              <p className="mt-1 text-sm text-gray-700 sm:text-base">Find cafes &amp; restaurants and save them to your list</p>
            </div>
            <p className="hidden shrink-0 text-right font-serif text-2xl font-semibold italic leading-[1.05] text-[#171513] md:block lg:text-3xl">
              Good Food<br />Good Mood <span className="text-brand-500">♡</span>
            </p>
          </div>

          <div data-scroll-reveal className="relative z-10 mt-5 grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
            <label className="relative block min-w-0">
              <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                aria-label="Search cafes and restaurants"
                className="input h-12 rounded-full border-white bg-white/95 pl-11 pr-4 shadow-sm placeholder:text-gray-400 focus:border-orange-200 focus:ring-orange-100"
                placeholder="Search coffee, biryani, Indiranagar..."
                value={q}
                onChange={(event) => setQ(event.target.value)}
              />
            </label>
            <label className="relative block min-w-0">
              <SlidersHorizontal size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
              <select
                aria-label="Sort restaurants"
                className="input h-12 rounded-full border-white bg-white/95 pl-11 pr-9 shadow-sm"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
              >
                <option value="rating">Sort: Top rated</option>
                <option value="cost">Sort: Cost low → high</option>
              </select>
            </label>
          </div>

          <div data-scroll-reveal className="relative z-10 mt-3 flex flex-wrap gap-2">
            {[
              ['All', null],
              ['Cafe', Coffee],
              ['Restaurant', UtensilsCrossed],
            ].map(([filter, Icon]) => {
              const selected = type === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setType(filter)}
                  className={cx(
                    'inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-sm transition',
                    selected ? 'bg-[#171513] text-white' : 'border border-white/80 bg-white/85 text-gray-700 hover:bg-white',
                  )}
                >
                  {Icon && <Icon size={17} />}
                  {filter === 'All' ? 'All' : `${filter}s`}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-none px-4 pb-28 pt-5 sm:pt-6">
        {list.length ? (
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-stagger-cards>
            {list.map((restaurant) => {
              const saved = currentUser.myRestaurants?.includes(restaurant.id);
              return (
                <article key={restaurant.id} className="group relative min-w-0 overflow-hidden rounded-[20px] border border-orange-100/70 bg-white shadow-[0_8px_24px_rgba(74,49,28,0.09)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(74,49,28,0.14)]">
                  <Link to={`/app/r/${restaurant.id}`} aria-label={`Open ${restaurant.name}`} className="block">
                    <div className="relative h-36 overflow-hidden sm:h-[136px]">
                      <Cover restaurant={restaurant} className="h-full w-full transition duration-300 group-hover:scale-[1.03]" />
                      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-black/5" />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white shadow-sm">
                        <Star size={13} fill="currentColor" /> {restaurant.rating}
                      </span>
                    </div>
                    <div className="relative min-w-0 p-3.5">
                      <h2 className="truncate pr-10 text-base font-extrabold leading-tight text-[#171513]">{restaurant.name}</h2>
                      <p className="mt-0.5 truncate text-sm text-gray-600">{restaurant.cuisine}</p>
                      <div className="mt-2 flex min-w-0 items-center gap-2 text-xs text-gray-600">
                        <span className="inline-flex shrink-0 items-center gap-1"><Clock size={14} />{restaurant.eta}</span>
                        <span aria-hidden="true" className="text-gray-300">|</span>
                        <span className="truncate">{restaurant.area}</span>
                      </div>
                      <span className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-orange-50 text-brand-600 transition group-hover:translate-x-0.5">
                        <ArrowRight size={19} />
                      </span>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label={saved ? `Remove ${restaurant.name} from saved cafes` : `Save ${restaurant.name}`}
                    aria-pressed={Boolean(saved)}
                    onClick={() => toggleFav(restaurant.id)}
                    className="absolute left-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-gray-700 shadow-md transition hover:scale-105"
                  >
                    <Heart size={18} className={saved ? 'fill-brand-500 text-brand-500' : ''} />
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState icon={Search} title="No matches" body="Try a different search." />
        )}
      </main>
    </div>
  );
}
