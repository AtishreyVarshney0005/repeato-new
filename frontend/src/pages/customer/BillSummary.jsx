import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { inr } from '../../lib/format.js';
import { cx } from '../../components/ui/index.jsx';

/** Itemised bill – used on Cart, Payment and Order detail (invoice). */
export default function BillSummary({ bill, mode, compact = false, gstin }) {
  const [openTax, setOpenTax] = useState(false);
  const Row = ({ label, value, tone, sub }) => (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className={cx('text-gray-600', tone === 'green' && 'text-emerald-700')}>{label}{sub && <span className="block text-[11px] text-muted">{sub}</span>}</span>
      <span className={cx('font-medium', tone === 'green' && 'text-emerald-700')}>{value}</span>
    </div>
  );
  return (
    <div className="space-y-2">
      <Row label="Item total" value={inr(bill.itemTotal)} />
      {bill.couponDiscount > 0 && <Row label={`Coupon discount${bill.couponCode ? ` (${bill.couponCode})` : ''}`} value={`− ${inr(bill.couponDiscount)}`} tone="green" />}
      {mode === 'dine-in' && bill.serviceCharge > 0 && <Row label={`Service charge${bill.serviceChargePct != null ? ` (${bill.serviceChargePct}%)` : ''}`} value={inr(bill.serviceCharge)} sub="Optional – ask staff to remove" />}
      {bill.packaging > 0 && <Row label="Packaging charges" value={inr(bill.packaging)} />}
      {mode === 'delivery' && <Row label="Delivery fee" value={bill.delivery ? inr(bill.delivery) : <span className="text-emerald-700">FREE</span>} />}
      {bill.platformFee > 0 && <Row label="Platform fee" value={inr(bill.platformFee)} />}
      <button type="button" onClick={() => setOpenTax((o) => !o)} className="flex w-full items-center justify-between text-sm">
        <span className="flex items-center gap-1 text-gray-600">GST ({bill.gstRate}%) <ChevronDown size={14} className={cx('transition', openTax && 'rotate-180')} /></span>
        <span className="font-medium">{inr(bill.gst)}</span>
      </button>
      {openTax && (
        <div className="ml-3 space-y-1 border-l-2 border-gray-100 pl-3 text-xs text-muted">
          <div className="flex justify-between"><span>CGST {bill.gstRate / 2}%</span><span>{inr(bill.cgst ?? bill.gst / 2)}</span></div>
          <div className="flex justify-between"><span>SGST {bill.gstRate / 2}%</span><span>{inr(bill.sgst ?? bill.gst / 2)}</span></div>
          {gstin && <div>GSTIN: {gstin}</div>}
        </div>
      )}
      <div className="flex justify-between border-t border-dashed pt-2 text-sm font-semibold"><span>Order total</span><span>{inr(bill.total)}</span></div>
      {(bill.coinsValue > 0 || bill.coinsRedeemed > 0) && <Row label={`Coins redeemed (${bill.coinsUsed ?? bill.coinsRedeemed})`} value={`− ${inr(bill.coinsValue ?? bill.coinsRedeemed)}`} tone="green" />}
      {bill.walletUsed > 0 && <Row label="Repeato wallet" value={`− ${inr(bill.walletUsed)}`} tone="green" />}
      <div className={cx('flex justify-between border-t pt-3 font-extrabold', compact ? 'text-base' : 'text-lg')}><span>To pay</span><span>{inr(bill.payable)}</span></div>
    </div>
  );
}
