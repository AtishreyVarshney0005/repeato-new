import { useNavigate } from 'react-router-dom';
import { useStore } from '../../context/StoreContext.jsx';
import { useToast } from '../../components/ui/Toast.jsx';

/** Rebuilds the cart from a past order (skipping items no longer available). */
export function useReorder() {
  const { db, setCart } = useStore();
  const nav = useNavigate();
  const toast = useToast();
  return (order) => {
    const items = {};
    let skipped = 0;
    order.items.forEach((l) => {
      const mi = db.menuItems.find((m) => m.id === l.itemId);
      if (mi && mi.available) items[mi.id] = l.qty; else skipped++;
    });
    if (!Object.keys(items).length) return toast('These items are no longer available', 'error');
    setCart({ restaurantId: order.restaurantId, items, mode: 'takeaway', table: '', addressId: null, couponId: null, coinsToUse: 0, walletOn: false });
    if (skipped) toast(`${skipped} item(s) unavailable and were skipped`, 'info');
    nav('/app/cart');
  };
}
