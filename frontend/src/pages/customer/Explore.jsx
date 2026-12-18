import { useEffect, useState } from 'react';
import { Search, Heart } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { cx, EmptyState } from '../../components/ui/index.jsx';
import { RestaurantCard } from '../../components/RestaurantBits.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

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
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight">Explore</h1>
      <p className="text-sm text-muted">Find cafes & restaurants and save them to your list</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-10" placeholder="Search coffee, biryani, Indiranagar…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input sm:w-48" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rating">Sort: Top rated</option>
          <option value="cost">Sort: Cost low → high</option>
        </select>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
        {['All', 'Cafe', 'Restaurant'].map((t) => (
          <button key={t} onClick={() => setType(t)} className={cx('shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold', type === t ? 'bg-ink text-white' : 'border bg-white text-gray-600')}>{t === 'All' ? 'All' : `${t}s`}</button>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((r) => (
          <div key={r.id} className="relative">
            <RestaurantCard restaurant={r} />
            <button onClick={() => toggleFav(r.id)} aria-label="Save" className="absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 shadow">
              <Heart size={16} className={currentUser.myRestaurants?.includes(r.id) ? 'fill-brand-500 text-brand-500' : 'text-gray-500'} />
            </button>
          </div>
        ))}
      </div>
      {!list.length && <EmptyState icon={Search} title="No matches" body="Try a different search." />}
    </div>
  );
}
