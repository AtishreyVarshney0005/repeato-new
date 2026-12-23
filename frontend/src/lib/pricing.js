// ─────────────────────────────────────────────────────────────────────────────
// Billing + rewards engine. Pure functions so they can be unit-tested and
// mirrored 1:1 on the backend (the server must always recompute the bill —
// never trust totals sent from the client).
// ─────────────────────────────────────────────────────────────────────────────

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const isOnline = (mode) => mode === 'delivery' || mode === 'takeaway';

/** Price a single item for a given order mode (online prices carry the restaurant's markup). */
export function unitPrice(item, restaurant, mode) {
  if (!isOnline(mode)) return item.price;
  return Math.round(item.price * (1 + (restaurant.settings.online.priceMarkupPct || 0) / 100));
}

export function tierFor(visits, platform) {
  const tiers = [...platform.tiers].sort((a, b) => b.minVisits - a.minVisits);
  const current = tiers.find((t) => visits >= t.minVisits) || platform.tiers[0];
  const asc = [...platform.tiers].sort((a, b) => a.minVisits - b.minVisits);
  const next = asc.find((t) => t.minVisits > visits) || null;
  return { ...current, next, visitsToNext: next ? next.minVisits - visits : 0 };
}

/** Validate a coupon against the cart. Returns { ok, discount, reason }. */
export function evaluateCoupon(coupon, { itemTotal, restaurantId, userId, lines = [], now = Date.now() }) {
  if (!coupon) return { ok: false, discount: 0 };
  if (!coupon.active) return { ok: false, discount: 0, reason: 'This coupon is no longer active' };
  if (coupon.visibleToCustomers === false) return { ok: false, discount: 0, reason: 'This coupon is not available' };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, discount: 0, reason: 'Coupon is not active yet' };
  if (coupon.expiresAt != null && coupon.expiresAt <= now) return { ok: false, discount: 0, reason: 'Coupon expired' };
  if (coupon.maxTotalUses != null && coupon.usageCount >= coupon.maxTotalUses) return { ok: false, discount: 0, reason: 'Coupon usage limit reached' };
  if (coupon.maxUsesPerCustomer != null && coupon.usageCountForCustomer >= coupon.maxUsesPerCustomer) return { ok: false, discount: 0, reason: 'You have already reached this coupon usage limit' };
  const restaurantIds = coupon.restaurantIds || [];
  if (
    (restaurantIds.length && !restaurantIds.includes(restaurantId))
    || (!restaurantIds.length && coupon.restaurantId && coupon.restaurantId !== restaurantId)
  ) return { ok: false, discount: 0, reason: 'Not valid at this restaurant' };
  if (coupon.userId && coupon.userId !== userId) return { ok: false, discount: 0, reason: 'This coupon belongs to another account' };
  if (coupon.usedBy?.includes(userId)) return { ok: false, discount: 0, reason: 'You have already used this coupon' };
  if (itemTotal < coupon.minOrder) return { ok: false, discount: 0, reason: `Add ₹${r2(coupon.minOrder - itemTotal)} more to use this coupon` };
  const categories = coupon.applicableCategories || [];
  const productIds = coupon.applicableProductIds || [];
  const scopedLines = categories.length || productIds.length
    ? lines.filter(({ item }) => categories.includes(item.category) || productIds.includes(item.id))
    : lines;
  const discountableTotal = categories.length || productIds.length
    ? r2(scopedLines.reduce((sum, line) => sum + (line.total ?? line.price * line.qty), 0))
    : itemTotal;
  if (!discountableTotal) return { ok: false, discount: 0, reason: 'This coupon does not apply to the items in your order' };
  const raw = coupon.type === 'percent' ? (discountableTotal * coupon.value) / 100 : coupon.value;
  return { ok: true, discount: r2(Math.min(raw, coupon.maxDiscount ?? raw, discountableTotal)) };
}

/**
 * Build the full bill.
 * @param lines   [{ item, qty }]
 * @param opts    { mode, coupon, coinsToUse, walletToUse, coinBalance, walletBalance, userId }
 */
export function computeBill(lines, restaurant, platform, opts = {}) {
  const { mode = 'takeaway', coupon = null, coinsToUse = 0, walletToUse = 0, coinBalance = 0, walletBalance = 0, userId } = opts;
  const s = restaurant.settings;
  const online = isOnline(mode);

  const priced = lines.map(({ item, qty }) => ({ item, qty, price: unitPrice(item, restaurant, mode), total: unitPrice(item, restaurant, mode) * qty }));
  const itemTotal = r2(priced.reduce((a, l) => a + l.total, 0));

  const couponResult = evaluateCoupon(coupon, { itemTotal, restaurantId: restaurant.id, userId, lines: priced });
  const couponDiscount = couponResult.ok ? couponResult.discount : 0;
  const taxableItems = r2(itemTotal - couponDiscount);

  const serviceCharge = !online ? r2((taxableItems * (s.dineIn.serviceChargePct || 0)) / 100) : 0;
  const packaging = online && itemTotal > 0 ? s.online.packagingFee : 0;
  const delivery = mode === 'delivery' && itemTotal > 0 && taxableItems < s.online.freeDeliveryAbove ? s.online.deliveryFee : 0;

  // GST on food + service charge + packaging; delivery & platform fee shown separately (simplified).
  const gstBase = taxableItems + serviceCharge + packaging;
  const gst = r2((gstBase * s.gstRate) / 100);
  const cgst = r2(gst / 2);
  const sgst = r2(gst - cgst);
  const platformFee = online && itemTotal > 0 ? platform.platformFee : 0;

  const total = r2(taxableItems + serviceCharge + packaging + delivery + gst + platformFee);

  // Coins: capped by balance and by the restaurant's max-redeem %
  const maxCoinsByRule = Math.floor((total * (s.loyalty.maxRedeemPct || 0)) / 100 / platform.coinValue);
  const coinsRedeemable = Math.max(0, Math.min(coinBalance, maxCoinsByRule));
  const coinsUsed = Math.max(0, Math.min(coinsToUse, coinsRedeemable));
  const coinsValue = r2(coinsUsed * platform.coinValue);

  const walletUsable = r2(Math.max(0, Math.min(walletBalance, total - coinsValue)));
  const walletUsed = r2(Math.max(0, Math.min(walletToUse, walletUsable)));

  const payable = r2(Math.max(0, total - coinsValue - walletUsed));
  const savings = r2(couponDiscount + coinsValue + (mode === 'delivery' && delivery === 0 && itemTotal > 0 ? s.online.deliveryFee : 0));

  const minOrderShortfall = online && itemTotal > 0 && itemTotal < s.online.minOrder ? r2(s.online.minOrder - itemTotal) : 0;
  const freeDeliveryGap = mode === 'delivery' && delivery > 0 ? r2(s.online.freeDeliveryAbove - taxableItems) : 0;

  return {
    mode, priced, itemTotal, couponDiscount, couponResult, serviceCharge, serviceChargePct: s.dineIn.serviceChargePct,
    packaging, delivery, gst, cgst, sgst, gstRate: s.gstRate, platformFee, total,
    coinsRedeemable, coinsUsed, coinsValue, walletUsable, walletUsed, payable, savings, minOrderShortfall, freeDeliveryGap,
  };
}

/** Rewards a customer earns for an order — the revisit engine. */
export function computeRewards({ bill, restaurant, platform, loyaltyEntry, paymentMethod, activeCampaigns = [] }) {
  const s = restaurant.settings.loyalty;
  const visits = loyaltyEntry?.visits || 0;
  const tier = tierFor(visits, platform);
  const doubleCoins = activeCampaigns.some((c) => c.type === 'double_coins' && c.status === 'active');
  const eligibleSpend = Math.max(0, bill.itemTotal - bill.couponDiscount);
  const baseCoins = Math.floor(eligibleSpend / 100) * s.coinsPer100;
  const coins = Math.round(baseCoins * tier.multiplier * (doubleCoins ? 2 : 1));

  const prepaid = paymentMethod !== 'cash';
  const cashback = prepaid && isOnline(bill.mode) ? r2(Math.min((bill.payable * platform.onlineCashbackPct) / 100, platform.onlineCashbackCap)) : 0;

  const stampsBefore = loyaltyEntry?.stamps || 0;
  const stampsAfter = stampsBefore + 1;
  const stampCardCompleted = stampsAfter >= s.stampTarget;
  const scratchBonus = Math.random() < 0.6 ? [5, 10, 15, 20, 25][Math.floor(Math.random() * 5)] : 0;

  return {
    coins, baseCoins, multiplier: tier.multiplier, tierName: tier.name, doubleCoins, cashback,
    stampsAfter: stampCardCompleted ? 0 : stampsAfter, stampTarget: s.stampTarget, stampCardCompleted,
    stampReward: s.stampReward, stampRewardValue: s.stampRewardValue, scratchBonus,
  };
}
