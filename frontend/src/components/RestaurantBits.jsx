import { Link } from 'react-router-dom';
import { Star, Clock, Coins, Crown } from 'lucide-react';
import { useStore, useLoyalty } from '../context/StoreContext.jsx';
import { tierFor } from '../lib/pricing.js';
import { cx } from './ui/index.jsx';

export function getRestaurantImage(restaurant) {
  return restaurant?.coverImage || restaurant?.settings?.coverImage || null;
}

export function Cover({ restaurant, className = '' }) {
  const image = getRestaurantImage(restaurant);
  return (
    <div className={cx('relative grid place-items-center bg-gradient-to-br', restaurant.cover, className)}>
      {image
        ? <img src={image} alt={restaurant.name} className="absolute inset-0 h-full w-full object-cover" />
        : <span className="text-5xl drop-shadow" aria-hidden="true">{restaurant.emoji || '🍽️'}</span>}
    </div>
  );
}

export function TierBadge({ name }) {
  const style = { Gold: 'bg-amber-100 text-amber-800', Silver: 'bg-slate-100 text-slate-700', Bronze: 'bg-orange-100 text-orange-800' }[name];
  return <span className={cx('chip', style)}><Crown size={12} />{name}</span>;
}

export function RestaurantCard({ restaurant, showLoyalty = true }) {
  const { currentUser, db } = useStore();
  const L = useLoyalty(currentUser.id, restaurant.id);
  const tier = tierFor(L.visits, db.platform);
  const now = Date.now();
  const offer = db.coupons.find((c) => {
    const restaurantIds = c.restaurantIds || [];
    const appliesToRestaurant = restaurantIds.length
      ? restaurantIds.includes(restaurant.id)
      : (!c.restaurantId || c.restaurantId === restaurant.id);
    return appliesToRestaurant && c.active && c.visibleToCustomers !== false
      && (!c.startsAt || c.startsAt <= now) && (c.expiresAt == null || c.expiresAt > now)
      && (c.maxTotalUses == null || c.usageCount < c.maxTotalUses)
      && (c.maxUsesPerCustomer == null || c.usageCountForCustomer < c.maxUsesPerCustomer)
      && (!c.userId || c.userId === currentUser.id)
      && (c.targetAudience !== 'selected' || c.customerIds?.includes(currentUser.id) || c.userId === currentUser.id)
      && !c.usedBy?.includes(currentUser.id);
  });
  return (
    <Link to={`/app/r/${restaurant.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative">
        <Cover restaurant={restaurant} className="h-32" />
        {offer && <span className="absolute bottom-2 left-2 rounded-lg bg-ink/85 px-2 py-1 text-[11px] font-bold text-white">🏷️ {offer.title}</span>}
        {showLoyalty && L.visits > 0 && <span className="absolute right-2 top-2"><TierBadge name={tier.name} /></span>}
      </div>
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-tight">{restaurant.name}</h3>
          <span className="flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold text-white"><Star size={11} fill="currentColor" />{restaurant.rating}</span>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted">{restaurant.cuisine}</p>
        <div className="mt-2 flex items-center gap-3 text-xs text-gray-600">
          <span className="flex items-center gap-1"><Clock size={12} />{restaurant.eta}</span>
          <span>{restaurant.area}</span>
        </div>
        {showLoyalty && L.visits > 0 && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-brand-50 px-2.5 py-2 text-xs">
            <span className="flex items-center gap-1 font-bold text-brand-700"><Coins size={13} />{L.coins} coins</span>
            <StampDots stamps={L.stamps} target={restaurant.settings.loyalty.stampTarget} small />
          </div>
        )}
      </div>
    </Link>
  );
}

export function StampDots({ stamps, target, small }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: target }).map((_, i) => (
        <span key={i} className={cx('rounded-full', small ? 'h-2.5 w-2.5' : 'grid h-9 w-9 place-items-center text-sm', i < stamps ? 'bg-brand-500 text-white' : small ? 'bg-brand-200' : 'border-2 border-dashed border-brand-300 text-brand-300')}>
          {!small && (i < stamps ? '✓' : i === target - 1 ? '🎁' : '')}
        </span>
      ))}
    </div>
  );
}

export function LoyaltyCard({ restaurant, compact }) {
  const { currentUser, db } = useStore();
  const L = useLoyalty(currentUser.id, restaurant.id);
  const tier = tierFor(L.visits, db.platform);
  const target = restaurant.settings.loyalty.stampTarget;
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink to-ink-700 p-4 text-white">
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-500/40 blur-xl" />
      <div className="relative flex items-start justify-between">
        <div>
          <div className="text-xs text-gray-400">Your loyalty at {restaurant.name}</div>
          <div className="mt-1 flex items-baseline gap-1.5"><span className="text-3xl font-extrabold">{L.coins}</span><span className="text-sm text-gray-300">coins = ₹{L.coins * db.platform.coinValue}</span></div>
        </div>
        <TierBadge name={tier.name} />
      </div>
      {!compact && (
        <>
          <div className="relative mt-4 flex items-center justify-between gap-3">
            <StampDots stamps={L.stamps} target={target} />
          </div>
          <div className="relative mt-2 text-xs text-gray-300">
            {target - L.stamps} more visit{target - L.stamps === 1 ? '' : 's'} → <b className="text-brand-400">{restaurant.settings.loyalty.stampReward}</b>
            {tier.next && <> · {tier.visitsToNext} to {tier.next.name} ({tier.next.multiplier}× coins)</>}
          </div>
        </>
      )}
    </div>
  );
}
