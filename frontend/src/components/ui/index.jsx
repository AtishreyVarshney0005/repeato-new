import { useEffect } from 'react';
import { X, TrendingUp, TrendingDown } from 'lucide-react';
import { initials, ORDER_STATUS } from '../../lib/format.js';
import logoImage from '../../../assets/logo-small.png';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

export function Logo({ dark = false, size = 'md', className = '' }) {
  const s = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  return (
    <div className={cx('flex items-center gap-2 font-extrabold tracking-tight', className)}>
      <img src={logoImage} alt="" className={cx(s, 'shrink-0 object-contain')} />
      <span className={cx(size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-xl', 'font-logo font-bold', dark ? 'text-white' : 'text-ink')}>Repeato</span>
    </div>
  );
}

const variants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/30',
  secondary: 'bg-ink text-white hover:bg-ink-700',
  outline: 'border border-gray-300 bg-white text-ink hover:bg-gray-50',
  ghost: 'text-ink hover:bg-gray-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
};
const sizes = { sm: 'h-8 px-3 text-xs', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' };

export function Button({ variant = 'primary', size = 'md', className = '', icon: Icon, iconRight: IconRight, loading, children, ...props }) {
  return (
    <button
      className={cx('inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none', variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : Icon && <Icon size={size === 'sm' ? 14 : 18} />}
      {children}
      {IconRight && <IconRight size={size === 'sm' ? 14 : 18} />}
    </button>
  );
}

const tones = {
  green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-700', amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700',
  indigo: 'bg-indigo-50 text-indigo-700', violet: 'bg-violet-50 text-violet-700', orange: 'bg-brand-50 text-brand-700', gray: 'bg-gray-100 text-gray-700', dark: 'bg-ink text-white',
};
export function Badge({ tone = 'gray', className = '', children }) {
  return <span className={cx('chip', tones[tone], className)}>{children}</span>;
}
export function StatusBadge({ status }) {
  const s = ORDER_STATUS[status] || { label: status, tone: 'gray' };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
export function AccountStatus({ status }) {
  const map = { active: 'green', blocked: 'red', pending: 'amber', suspended: 'red', scheduled: 'blue', paused: 'gray', ended: 'gray' };
  return <Badge tone={map[status] || 'gray'} className="capitalize">{status}</Badge>;
}

export function Card({ className = '', children, ...p }) {
  return <div className={cx('card', className)} {...p}>{children}</div>;
}

export function Field({ label, hint, error, children, className = '' }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="label">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
export function Input({ icon: Icon, className = '', suffix, ...props }) {
  return (
    <div className="relative">
      {Icon && <Icon size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />}
      <input className={cx('input', Icon && 'pl-10', suffix && 'pr-12', className)} {...props} />
      {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">{suffix}</span>}
    </div>
  );
}
export function Select({ className = '', children, ...p }) {
  return <select className={cx('input appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%236B7280%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22/%3E%3C/svg%3E")] bg-[length:14px] bg-[right_12px_center] bg-no-repeat pr-9', className)} {...p}>{children}</select>;
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx('relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:opacity-50', checked ? 'bg-brand-500' : 'bg-gray-300')}>
      <span className={cx('inline-block h-5 w-5 transform rounded-full bg-white shadow transition', checked ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}

export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div className={cx('flex gap-1 overflow-x-auto scrollbar-none border-b border-gray-200', className)}>
      {tabs.map((t) => {
        const v = typeof t === 'string' ? t : t.value; const l = typeof t === 'string' ? t : t.label;
        return (
          <button key={v} onClick={() => onChange(v)}
            className={cx('whitespace-nowrap px-3.5 py-2.5 text-sm font-semibold border-b-2 -mb-px transition', value === v ? 'border-brand-500 text-brand-600' : 'border-transparent text-muted hover:text-ink')}>
            {l}{t.count != null && <span className="ml-1.5 rounded-full bg-gray-100 px-1.5 text-xs text-gray-600">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-gray-100 p-1', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} disabled={o.disabled}
          className={cx('flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition disabled:opacity-40', value === o.value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink')}>
          {o.icon && <o.icon size={15} />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name, size = 36, className = '', color }) {
  const hue = [...(name || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return (
    <span className={cx('inline-grid shrink-0 place-items-center rounded-full font-bold text-white', className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: color || `hsl(${hue} 65% 55%)` }}>
      {initials(name)}
    </span>
  );
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  const w = size === 'lg' ? 'sm:max-w-2xl' : size === 'sm' ? 'sm:max-w-sm' : 'sm:max-w-lg';
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className={cx('w-full max-h-[92vh] overflow-hidden flex flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl', w)} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        {title && (
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="text-base font-bold">{title}</h3>
            <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100" aria-label="Close"><X size={18} /></button>
          </div>
        )}
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t px-5 py-3 flex justify-end gap-2 safe-bottom">{footer}</div>}
      </div>
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, delta, tone = 'orange', sub }) {
  const up = delta == null || delta >= 0;
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between">
        <span className={cx('grid h-10 w-10 place-items-center rounded-xl', tones[tone])}>{Icon && <Icon size={20} />}</span>
        {delta != null && (
          <span className={cx('flex items-center gap-0.5 text-xs font-semibold', up ? 'text-emerald-600' : 'text-red-600')}>
            {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}{Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="mt-3 text-2xl font-extrabold tracking-tight">{value}</div>
      <div className="text-xs font-medium text-muted">{label}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, body, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      {Icon && <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500"><Icon size={26} /></span>}
      <h3 className="font-bold">{title}</h3>
      {body && <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Responsive table: real table on md+, stacked cards on mobile */
export function DataTable({ columns, rows, rowKey = 'id', onRowClick, empty = 'No records' }) {
  if (!rows.length) return <div className="py-10 text-center text-sm text-muted">{empty}</div>;
  return (
    <>
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs font-semibold uppercase tracking-wide text-muted">
              {columns.map((c) => <th key={c.key} className={cx('px-4 py-3', c.className)}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[rowKey]} onClick={() => onRowClick?.(r)} className={cx('border-b last:border-0', onRowClick && 'cursor-pointer hover:bg-gray-50')}>
                {columns.map((c) => <td key={c.key} className={cx('px-4 py-3', c.className)}>{c.render ? c.render(r) : r[c.key]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="md:hidden divide-y">
        {rows.map((r) => (
          <div key={r[rowKey]} onClick={() => onRowClick?.(r)} className="py-3 space-y-1.5">
            {columns.filter((c) => !c.hideMobile).map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-xs text-muted">{c.label}</span>
                <span className="text-right">{c.render ? c.render(r) : r[c.key]}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export function VegMark({ veg }) {
  return (
    <span title={veg ? 'Veg' : 'Non-veg'} className={cx('inline-grid h-4 w-4 place-items-center rounded-[3px] border-2', veg ? 'border-emerald-600' : 'border-red-600')}>
      <span className={cx('h-1.5 w-1.5 rounded-full', veg ? 'bg-emerald-600' : 'bg-red-600')} />
    </span>
  );
}

export function QtyStepper({ qty, onChange, size = 'md' }) {
  const h = size === 'sm' ? 'h-8' : 'h-9';
  if (!qty) return <Button size="sm" variant="soft" className={cx('min-w-[78px] border border-brand-200', h)} onClick={() => onChange(1)}>ADD</Button>;
  return (
    <div className={cx('inline-flex items-center rounded-xl bg-brand-500 text-white font-bold', h)}>
      <button className="px-2.5 h-full" onClick={() => onChange(-1)} aria-label="Decrease">−</button>
      <span className="min-w-[22px] text-center text-sm">{qty}</span>
      <button className="px-2.5 h-full" onClick={() => onChange(1)} aria-label="Increase">+</button>
    </div>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}
