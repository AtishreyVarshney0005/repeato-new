import { useMemo } from 'react';
import { useStore } from '../../context/StoreContext.jsx';
import { tierFor } from '../../lib/pricing.js';

export function useMyRestaurant() {
  const { db, currentUser } = useStore();
  return useMemo(() => {
    const restaurant = db.restaurants.find((r) => r.id === currentUser.restaurantId);
    const orders = db.orders.filter((o) => o.restaurantId === restaurant?.id);
    const menu = db.menuItems.filter((m) => m.restaurantId === restaurant?.id);
    const campaigns = db.campaigns.filter((c) => c.restaurantId === restaurant?.id);
    const coupons = db.coupons.filter((c) => c.restaurantId === restaurant?.id);
    const customers = restaurant?.apiManaged
      ? (db.restaurantCustomers || []).map((customer) => {
        const days = Math.floor((Date.now() - customer.lastVisit) / 86400000);
        return {
          ...customer,
          tier: tierFor(customer.visits, db.platform).name,
          daysSince: days,
          segment: days > 21 ? 'lapsed' : customer.visits >= 3 ? 'regular' : 'new',
        };
      })
      : Object.values(db.loyalty)
        .filter((loyalty) => loyalty.restaurantId === restaurant?.id)
        .map((loyalty) => {
          const user = db.users.find((entry) => entry.id === loyalty.userId);
          const days = Math.floor((Date.now() - loyalty.lastVisit) / 86400000);
          return {
            ...loyalty,
            id: loyalty.userId,
            user,
            orders: orders.filter((order) => order.userId === loyalty.userId && order.status !== 'cancelled').length,
            tier: tierFor(loyalty.visits, db.platform).name,
            daysSince: days,
            segment: days > 21 ? 'lapsed' : loyalty.visits >= 3 ? 'regular' : 'new',
          };
        })
        .filter((customer) => customer.user)
        .sort((a, b) => b.lifetimeSpend - a.lifetimeSpend);
    return { restaurant, orders, menu, campaigns, coupons, customers };
  }, [db, currentUser.restaurantId]);
}
