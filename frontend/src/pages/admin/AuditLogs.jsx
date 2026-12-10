import { useState } from 'react';
import { Search, Download } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Badge, Button, Card, DataTable, PageHeader, Select } from '../../components/ui/index.jsx';
import { dateTime } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';

const toneFor = (a) => (a.includes('block') || a.includes('suspend') || a.includes('delete') || a.includes('cancel') ? 'red' : a.includes('impersonate') ? 'violet' : a.includes('login') ? 'blue' : a.includes('create') || a.includes('signup') ? 'green' : 'gray');

export default function AAudit() {
  const { db } = useStore();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [group, setGroup] = useState('all');
  const rows = db.auditLogs.filter((a) => (role === 'all' || a.actorRole === role) && (group === 'all' || a.action.startsWith(group)) && `${a.actorName} ${a.action} ${a.target}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Audit logs" subtitle="Immutable record of every sensitive action (retained 1 year in production)"
        actions={<Button variant="secondary" icon={Download} onClick={() => downloadCsv('repeato-audit.csv', [['When', 'Actor', 'Role', 'Action', 'Target', 'IP', 'Device'], ...rows.map((a) => [new Date(a.at).toISOString(), a.actorName, a.actorRole, a.action, a.target, a.ip, a.device])])}>Export</Button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-9" placeholder="Search actor, action, target" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option><option value="customer">Customer</option><option value="restaurant">Restaurant</option><option value="admin">Admin</option></Select>
        <Select value={group} onChange={(e) => setGroup(e.target.value)}><option value="all">All actions</option>{['user', 'order', 'restaurant', 'menu', 'campaign', 'coupon', 'admin', 'platform'].map((g) => <option key={g} value={g}>{g}.*</option>)}</Select>
      </div>
      <Card className="p-2 sm:p-4">
        <DataTable rows={rows.slice(0, 150)} columns={[
          { key: 'at', label: 'When', render: (a) => <span className="whitespace-nowrap text-xs">{dateTime(a.at)}</span> },
          { key: 'actor', label: 'Actor', render: (a) => <div className="flex items-center gap-2"><Avatar name={a.actorName} size={26} /><span>{a.actorName}</span><span className="text-xs capitalize text-muted">{a.actorRole}</span></div> },
          { key: 'action', label: 'Action', render: (a) => <Badge tone={toneFor(a.action)} className="font-mono">{a.action}</Badge> },
          { key: 'target', label: 'Target', render: (a) => <span className="text-sm">{a.target}</span> },
          { key: 'ip', label: 'IP', hideMobile: true, render: (a) => <span className="font-mono text-xs">{a.ip}</span> },
          { key: 'device', label: 'Device', hideMobile: true },
        ]} />
      </Card>
    </div>
  );
}
