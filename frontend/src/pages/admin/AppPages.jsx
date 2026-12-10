import { Link, useNavigate } from 'react-router-dom';
import { ExternalLink, Eye } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, PageHeader } from '../../components/ui/index.jsx';

/** Admin map of every screen in the product, with one-click "view as" access. */
export default function APages() {
  const { db, impersonate } = useStore();
  const nav = useNavigate();
  const sampleOrder = db.orders.find((o) => o.userId === 'u-cust1');

  const groups = [
    {
      title: 'Public', as: null, pages: [
        ['Landing page', '/'], ['Login (passkey, OTP, Google, Microsoft)', '/login'], ['Sign up', '/signup'], ['Restaurant partner sign-up', '/signup?role=restaurant'],
      ],
    },
    {
      title: 'Customer app', as: 'u-cust1', pages: [
        ['Home', '/app'], ['Select visited cafes (onboarding)', '/app/select-cafes'], ['Scan table QR', '/app/select-cafes?scan=1'], ['Explore', '/app/explore'],
        ['Restaurant menu', '/app/r/r1'], ['Cart & checkout', '/app/cart'], ['Orders', '/app/orders'], ['Order detail & invoice', `/app/orders/${sampleOrder?.id}`],
        ['Order success & rewards', `/app/orders/${sampleOrder?.id}/success`], ['Rewards & wallet', '/app/rewards'], ['Notifications', '/app/notifications'], ['Profile', '/app/profile'],
      ],
    },
    {
      title: 'Restaurant console', as: 'u-own1', pages: [
        ['Dashboard', '/restaurant'], ['Live orders board', '/restaurant/orders'], ['Menu management', '/restaurant/menu'], ['Charges & GST', '/restaurant/charges'],
        ['Campaigns', '/restaurant/campaigns'], ['Create campaign', '/restaurant/campaigns/new'], ['Customers', '/restaurant/customers'], ['Restaurant profile', '/restaurant/profile'],
      ],
    },
  ];

  const open = (as, path) => {
    if (as) impersonate(as);
    nav(path);
  };

  return (
    <div>
      <PageHeader title="All application pages" subtitle="Jump into any screen. Customer & restaurant pages open in 'view as' mode – exit from the purple bar." />
      <div className="space-y-5">
        {groups.map((g) => (
          <Card key={g.title} className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">{g.title}</h2>
              {g.as && <span className="text-xs text-muted">as {db.users.find((u) => u.id === g.as)?.name}</span>}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {g.pages.map(([label, path]) => (
                g.as ? (
                  <button key={path} onClick={() => open(g.as, path)} className="flex items-center justify-between rounded-xl border p-3 text-left text-sm hover:border-brand-500 hover:bg-brand-50">
                    <span><span className="font-semibold">{label}</span><span className="block font-mono text-[11px] text-muted">{path}</span></span><Eye size={16} className="text-brand-500" />
                  </button>
                ) : (
                  <a key={path} href={`#${path}`} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border p-3 text-sm hover:border-brand-500 hover:bg-brand-50">
                    <span><span className="font-semibold">{label}</span><span className="block font-mono text-[11px] text-muted">{path}</span></span><ExternalLink size={16} className="text-brand-500" />
                  </a>
                )
              ))}
            </div>
          </Card>
        ))}
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Admin console</h2>
          <div className="flex flex-wrap gap-2">
            {[['Dashboard', '/admin'], ['Restaurants', '/admin/restaurants'], ['Users', '/admin/users'], ['Orders', '/admin/orders'], ['Transactions', '/admin/transactions'], ['Campaigns', '/admin/campaigns'], ['Audit logs', '/admin/audit'], ['Settings', '/admin/settings']].map(([l, p]) => <Link key={p} to={p}><Button size="sm" variant="outline">{l}</Button></Link>)}
          </div>
        </Card>
      </div>
    </div>
  );
}
