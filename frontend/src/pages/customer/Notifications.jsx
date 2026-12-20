import { useEffect, useMemo, useState } from 'react';
import { Bell, Check, ChevronRight, Clock3, Gift, ShoppingBag, Star, Tag } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Button, Card, cx } from '../../components/ui/index.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { timeAgo } from '../../lib/format.js';
import grillImage from '../../../assets/story-grill.webp';

const filters = [
  { id: 'all', label: 'All', icon: Bell },
  { id: 'offers', label: 'Offers', icon: Tag },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'rewards', label: 'Rewards', icon: Star },
];

function categoryOf(notification) {
  const title = notification.title.toLowerCase();
  const text = `${notification.title} ${notification.body}`.toLowerCase();
  if (/(order|pickup|prepar|ready|complet|accepted|cancel)/.test(title)) return 'orders';
  if (/(offer|coupon|discount|deal|promo)/.test(text)) return 'offers';
  if (/(reward|coin|wallet|stamp|loyalty)/.test(text)) return 'rewards';
  return 'all';
}

function iconFor(category) {
  if (category === 'orders') return ShoppingBag;
  if (category === 'offers') return Tag;
  if (category === 'rewards') return Gift;
  return Bell;
}

export default function Notifications() {
  const { db, currentUser, markNotificationsRead } = useStore();
  const toast = useToast();
  const [filter, setFilter] = useState('all');
  const list = useMemo(
    () => db.notifications.filter((notification) => notification.userId === currentUser.id),
    [db.notifications, currentUser.id],
  );
  const unreadCount = list.filter((notification) => !notification.read).length;
  const visible = filter === 'all' ? list : list.filter((notification) => categoryOf(notification) === filter);

  useEffect(() => () => markNotificationsRead(currentUser.id), [currentUser.id, markNotificationsRead]);

  const markAllRead = async () => {
    const result = await markNotificationsRead(currentUser.id);
    if (result?.error) toast(result.error, 'error');
  };

  return (
    <div className="mx-auto w-full space-y-2 sm:space-y-3">
      <header className="relative isolate flex min-h-[170px] items-center overflow-hidden rounded-[26px] border border-orange-100 bg-gradient-to-r from-[#fff1df] via-[#ffe3bf] to-[#ffc27e] px-5 py-6 shadow-[0_12px_30px_rgba(154,79,24,0.10)] sm:min-h-[190px] sm:px-8">
        <img src={grillImage} alt="" aria-hidden="true" className="absolute inset-y-0 right-0 hidden h-full w-[38%] object-cover object-[center_45%] sm:block sm:w-[36%]" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#fff2e2] via-[#ffe8cf]/95 to-[#ffd199]/20" />
        <div aria-hidden="true" className="absolute -bottom-24 right-[18%] h-44 w-72 rounded-full bg-orange-400/30 blur-2xl" />
        <div className="relative z-10 flex w-full max-w-full items-center gap-4 sm:max-w-[52%] sm:gap-6">
          <span className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full bg-white/70 text-orange-500 shadow-[0_8px_24px_rgba(194,94,15,0.16)] sm:h-28 sm:w-28">
            <Bell size={54} strokeWidth={1.7} className="fill-amber-400 sm:h-16 sm:w-16" />
            <span aria-hidden="true" className="absolute -right-1 top-2 h-3 w-3 rounded-full bg-orange-500 shadow-[0_0_0_5px_rgba(249,115,22,.12)]" />
          </span>
          <div className="max-w-md">
            <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-orange-700 sm:text-xs">Stay in the loop</p>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#18203d] sm:text-4xl">Notifications</h1>
            <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-gray-700 sm:max-w-[280px] sm:text-base">Stay updated with the latest offers, order updates and exciting rewards!</p>
          </div>
        </div>
      </header>

      <Card className="min-h-[380px] overflow-hidden rounded-[26px] border border-orange-100 bg-white/90 p-3 shadow-[0_10px_30px_rgba(74,49,28,0.07)] sm:p-5">
        <div className="flex flex-col gap-3 border-b border-orange-100/80 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none" role="tablist" aria-label="Filter notifications">
            {filters.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                className={cx(
                  'inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition',
                  filter === id
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md shadow-orange-500/20'
                    : 'border border-orange-100 bg-white text-gray-700 hover:bg-orange-50',
                )}
              >
                <Icon size={16} />
                {label}
                {id === 'all' && unreadCount > 0 && <span className={cx('rounded-full px-1.5 py-0.5 text-[10px]', filter === id ? 'bg-white/20' : 'bg-orange-100 text-orange-700')}>{unreadCount}</span>}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="soft"
            size="sm"
            className="h-10 shrink-0 self-start rounded-full px-4 sm:self-auto"
            icon={Check}
            disabled={!unreadCount}
            onClick={markAllRead}
          >
            Mark all as read
          </Button>
        </div>

        {visible.length ? (
          <div className="space-y-2 pt-4">
            {visible.map((notification) => {
              const category = categoryOf(notification);
              const Icon = iconFor(category);
              return (
                <article
                  key={notification.id}
                  className={cx(
                    'group flex items-center gap-3 rounded-2xl border px-3 py-3.5 transition sm:gap-4 sm:px-4',
                    notification.read
                      ? 'border-transparent bg-white hover:border-orange-100 hover:bg-orange-50/50'
                      : 'border-orange-100 bg-gradient-to-r from-[#fff4e8] to-[#fffaf4]',
                  )}
                >
                  <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', notification.read ? 'bg-transparent' : 'bg-orange-500')} aria-label={notification.read ? 'Read' : 'Unread'} />
                  <span className={cx(
                    'grid h-14 w-14 shrink-0 place-items-center rounded-2xl sm:h-16 sm:w-16',
                    category === 'orders' ? 'bg-sky-100 text-sky-700' : category === 'offers' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-orange-600',
                  )}>
                    <Icon size={27} strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className={cx('truncate text-sm sm:text-base', notification.read ? 'font-semibold text-gray-800' : 'font-extrabold text-[#171513]')}>{notification.title}</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-gray-600 sm:text-sm">{notification.body}</p>
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 sm:text-xs">
                      <Clock3 size={13} /> {timeAgo(notification.at)}
                    </span>
                  </div>
                  <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-gray-700 shadow-sm transition group-hover:translate-x-0.5 group-hover:text-orange-600">
                    <ChevronRight size={20} />
                  </span>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-[290px] flex-col items-center justify-center px-4 py-10 text-center">
            <span className="relative mb-4 grid h-24 w-24 place-items-center rounded-full bg-gray-50 text-gray-300">
              <Bell size={54} strokeWidth={1.5} />
              <span aria-hidden="true" className="absolute -right-2 top-1 h-3 w-3 rounded-full bg-orange-300" />
              <span aria-hidden="true" className="absolute -left-2 top-6 h-2 w-2 rounded-full bg-orange-200" />
            </span>
            <h2 className="text-lg font-extrabold text-[#171513]">
              {list.length ? `No ${filter === 'all' ? '' : `${filter} `}notifications` : 'No more notifications'}
            </h2>
            <p className="mt-1 text-sm text-gray-500">{list.length ? 'Nothing to see here right now.' : "You're all caught up!"}</p>
            <span aria-hidden="true" className="mt-4 h-2 w-8 rounded-full border-b-[5px] border-orange-500" />
          </div>
        )}
      </Card>
    </div>
  );
}
