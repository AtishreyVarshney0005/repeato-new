import { useEffect, useState } from 'react';
import { MessageSquare, Star } from 'lucide-react';
import { useStore } from '../../context/StoreContext.jsx';
import { Avatar, Badge, Card, DataTable, EmptyState, PageHeader, StatCard, Tabs } from '../../components/ui/index.jsx';
import { dateTime } from '../../lib/format.js';
import { useToast } from '../../components/ui/Toast.jsx';

const PAGE_SIZE = 20;
const categoryTone = { restaurant: 'orange', platform: 'violet', food: 'green' };

function ratingLabel(rating, count) {
  return count ? `${Number(rating).toFixed(2)} / 5` : '— / 5';
}

export default function AReviews() {
  const { getAdminReviews } = useStore();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    getAdminReviews(page, PAGE_SIZE, category).then((result) => {
      if (!active) return;
      if (result.error) {
        setData(null);
        setLoadError(result.error);
        toast(result.error, 'error');
      } else {
        setData(result);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [category, getAdminReviews, page, toast]);

  const summary = data?.summary;
  const tabs = [
    { value: '', label: 'All reviews', count: summary?.totalReviews || 0 },
    { value: 'restaurant', label: 'Restaurant', count: summary?.restaurantReviewCount || 0 },
    { value: 'platform', label: 'Repeato', count: summary?.platformReviewCount || 0 },
    { value: 'food', label: 'Food', count: summary?.foodReviewCount || 0 },
  ];
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer reviews"
        subtitle="Ratings and feedback from completed orders across Repeato."
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          icon={Star}
          label="Restaurant average"
          value={ratingLabel(summary?.averageRestaurantRating, summary?.restaurantReviewCount)}
          sub={`${summary?.restaurantReviewCount || 0} restaurant ratings`}
          tone="orange"
        />
        <StatCard
          icon={Star}
          label="Repeato average"
          value={ratingLabel(summary?.averagePlatformRating, summary?.platformReviewCount)}
          sub={`${summary?.platformReviewCount || 0} platform ratings`}
          tone="violet"
        />
        <StatCard
          icon={Star}
          label="Food average"
          value={ratingLabel(summary?.averageFoodRating, summary?.foodReviewCount)}
          sub={`${summary?.foodReviewCount || 0} item ratings`}
          tone="green"
        />
        <StatCard
          icon={MessageSquare}
          label="Total reviews"
          value={summary?.totalReviews ?? '—'}
          sub="Across all three categories"
          tone="blue"
        />
      </div>

      <Card className="p-4 sm:p-5">
        <h2 className="mb-3 font-bold">Restaurant ratings</h2>
        <DataTable
          rows={summary?.restaurantAverages || []}
          rowKey="id"
          columns={[
            { key: 'restaurantName', label: 'Restaurant', render: (row) => <span className="font-semibold">{row.restaurantName}</span> },
            { key: 'averageRating', label: 'Average', render: (row) => <span className="font-bold text-amber-600">★ {Number(row.averageRating).toFixed(2)} / 5</span> },
            { key: 'reviewCount', label: 'Reviews' },
          ]}
          empty="Restaurant ratings will appear when customers review completed orders."
        />
      </Card>

      <Card className="p-4 sm:p-5">
        <h2 className="mb-3 font-bold">Food item ratings</h2>
        <DataTable
          rows={summary?.foodAverages || []}
          rowKey="id"
          columns={[
            { key: 'itemName', label: 'Food item', render: (row) => <span className="font-semibold">{row.itemName}</span> },
            { key: 'restaurantName', label: 'Restaurant' },
            { key: 'averageRating', label: 'Average', render: (row) => <span className="font-bold text-amber-600">★ {Number(row.averageRating).toFixed(2)} / 5</span> },
            { key: 'reviewCount', label: 'Reviews' },
          ]}
          empty="Food item ratings will appear when customers review completed orders."
        />
      </Card>

      <Card className="overflow-hidden p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Review history</h2>
            <p className="mt-0.5 text-xs text-muted">{data?.total || 0} matching reviews</p>
          </div>
        </div>
        <Tabs tabs={tabs} value={category} onChange={(value) => { setCategory(value); setPage(1); }} />

        <div className="mt-4 space-y-3">
          {loading && <p className="py-8 text-center text-sm text-muted" role="status">Loading reviews…</p>}
          {!loading && loadError && <p className="py-8 text-center text-sm text-red-600" role="alert">{loadError}</p>}
          {!loading && !loadError && !data?.reviews?.length && (
            <EmptyState icon={MessageSquare} title="No reviews yet" body="Customer reviews will appear here after an order is completed and reviewed." />
          )}
          {!loading && data?.reviews?.map((review) => (
            <article key={`${review.category}-${review.id}`} className="rounded-2xl border border-orange-100 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={review.customerName} size={36} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{review.customerName}</p>
                    <p className="truncate text-xs text-muted">{review.customerEmail}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={categoryTone[review.category]} className="capitalize">{review.category === 'platform' ? 'Repeato' : review.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-sm font-extrabold text-amber-600">
                    <Star size={15} className="fill-amber-400 text-amber-400" /> {review.rating} / 5
                  </span>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                <span>{review.restaurantName}</span>
                {review.itemName && <span>· {review.itemName}</span>}
                <span>· Order #{review.orderId}</span>
                <span>· {dateTime(review.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                {review.feedback || <span className="italic text-gray-400">No written feedback provided.</span>}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-orange-100 pt-3">
          <p className="text-xs text-muted">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button type="button" className="rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-40" disabled={loading || page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
            <button type="button" className="rounded-lg border px-3 py-1.5 text-sm font-semibold disabled:opacity-40" disabled={loading || page >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
          </div>
        </div>
      </Card>
    </div>
  );
}
