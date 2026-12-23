import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Button, Card, PageHeader } from '../../components/ui/index.jsx';

/** Admin map of product pages. */
export default function APages() {
  const groups = [
    {
      title: 'Public', pages: [
        ['Landing page', '/'], ['Login', '/login'], ['Sign up', '/signup'], ['Restaurant partner sign-up', '/signup?role=restaurant'],
      ],
    },
    {
      title: 'Customer app', pages: [
        ['Home', '/app'], ['Select visited cafes (onboarding)', '/app/select-cafes'], ['Explore', '/app/explore'],
        ['Restaurant menu', '/app/explore'], ['Cart & checkout', '/app/cart'], ['Orders', '/app/orders'],
        ['Rewards & wallet', '/app/rewards'], ['Notifications', '/app/notifications'], ['Profile', '/app/profile'],
      ],
    },
    {
      title: 'Restaurant console', pages: [
        ['Dashboard', '/restaurant'], ['Live orders board', '/restaurant/orders'], ['Menu management', '/restaurant/menu'], ['Charges & GST', '/restaurant/charges'],
        ['Campaigns', '/restaurant/campaigns'], ['Create campaign', '/restaurant/campaigns/new'], ['Customers', '/restaurant/customers'], ['Restaurant profile', '/restaurant/profile'],
      ],
    },
  ];

  return (
    <div>
      <PageHeader title="All application pages" subtitle="Open a page. Customer and restaurant screens require an authenticated account with the matching role." />
      <div className="space-y-5">
        {groups.map((g) => (
          <Card key={g.title} className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">{g.title}</h2>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {g.pages.map(([label, path]) => (
                <Link key={`${label}-${path}`} to={path} className="flex items-center justify-between rounded-xl border p-3 text-sm hover:border-brand-500 hover:bg-brand-50">
                  <span><span className="font-semibold">{label}</span><span className="block font-mono text-[11px] text-muted">{path}</span></span><ExternalLink size={16} className="text-brand-500" />
                </Link>
              ))}
            </div>
          </Card>
        ))}
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Admin console</h2>
          <div className="flex flex-wrap gap-2">
            {[['Dashboard', '/admin'], ['Restaurants', '/admin/restaurants'], ['Restaurant sales', '/admin/sales'], ['Users', '/admin/users'], ['Orders', '/admin/orders'], ['Transactions', '/admin/transactions'], ['Campaigns', '/admin/campaigns'], ['Reviews', '/admin/reviews'], ['Audit logs', '/admin/audit'], ['Settings', '/admin/settings']].map(([l, p]) => <Link key={p} to={p}><Button size="sm" variant="outline">{l}</Button></Link>)}
          </div>
        </Card>
      </div>
    </div>
  );
}
