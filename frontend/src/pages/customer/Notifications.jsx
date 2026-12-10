import { useEffect } from 'react';
import { Bell } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Card, EmptyState, cx } from '../../components/ui/index.jsx';
import { timeAgo } from '../../lib/format.js';

export default function Notifications() {
  const { db, currentUser, markNotificationsRead } = useStore();
  const list = db.notifications.filter((n) => n.userId === currentUser.id);
  // mark as read when leaving the page so the unread dots are visible on arrival
  useEffect(() => () => markNotificationsRead(currentUser.id), [currentUser.id, markNotificationsRead]);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Notifications</h1>
      <Card className="divide-y">
        {list.map((n) => (
          <div key={n.id} className={cx('flex gap-3 p-4', !n.read && 'bg-brand-50/50')}>
            <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-500')} />
            <div className="flex-1"><div className="text-sm font-semibold">{n.title}</div><div className="text-sm text-muted">{n.body}</div></div>
            <span className="shrink-0 text-xs text-muted">{timeAgo(n.at)}</span>
          </div>
        ))}
        {!list.length && <EmptyState icon={Bell} title="All caught up" />}
      </Card>
    </div>
  );
}
