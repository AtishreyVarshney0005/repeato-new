import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateCoupon } from '../src/lib/pricing.js';

const lines = [
  { item: { id: 'product-drink', category: 'Drinks' }, qty: 2, price: 100, total: 200 },
  { item: { id: 'product-main', category: 'Mains' }, qty: 1, price: 300, total: 300 },
];

const percentCoupon = {
  active: true,
  visibleToCustomers: true,
  type: 'percent',
  value: 20,
  minOrder: 0,
  maxDiscount: 50,
  usageCount: 2,
  maxTotalUses: 10,
  usageCountForCustomer: 1,
  maxUsesPerCustomer: 2,
};

test('discounts only items matching selected categories or products', () => {
  const categoryResult = evaluateCoupon(
    { ...percentCoupon, applicableCategories: ['Drinks'] },
    { itemTotal: 500, restaurantId: 'restaurant-1', userId: 'customer-1', lines },
  );
  const productResult = evaluateCoupon(
    { ...percentCoupon, applicableProductIds: ['product-main'] },
    { itemTotal: 500, restaurantId: 'restaurant-1', userId: 'customer-1', lines },
  );

  assert.equal(categoryResult.discount, 40);
  assert.equal(productResult.discount, 50);
});

test('rejects coupons that are hidden, not started, or past usage limits', () => {
  const input = { itemTotal: 500, restaurantId: 'restaurant-1', userId: 'customer-1', lines, now: 1000 };

  assert.equal(evaluateCoupon({ ...percentCoupon, visibleToCustomers: false }, input).ok, false);
  assert.equal(evaluateCoupon({ ...percentCoupon, startsAt: 2000 }, input).reason, 'Coupon is not active yet');
  assert.equal(evaluateCoupon({ ...percentCoupon, usageCount: 10 }, input).reason, 'Coupon usage limit reached');
  assert.equal(evaluateCoupon({ ...percentCoupon, usageCountForCustomer: 2 }, input).reason, 'You have already reached this coupon usage limit');
});

test('supports unlimited expiry and verifies restaurant targeting', () => {
  const unlimitedCoupon = { active: true, type: 'flat', value: 25, minOrder: 0, expiresAt: null };
  assert.equal(evaluateCoupon(unlimitedCoupon, { itemTotal: 100, restaurantId: 'restaurant-1', userId: 'customer-1' }).discount, 25);
  assert.equal(
    evaluateCoupon(
      { ...percentCoupon, restaurantIds: ['restaurant-2'] },
      { itemTotal: 500, restaurantId: 'restaurant-1', userId: 'customer-1', lines },
    ).reason,
    'Not valid at this restaurant',
  );
});
