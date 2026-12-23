import { useState } from 'react';
import { CheckCircle2, MessageSquare, Send, Smartphone, Star, Store, UtensilsCrossed } from 'lucide-react';
import { Button, Card } from '../../components/ui/index.jsx';

function StarPicker({ label, value, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const activeRating = hovered || value;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex items-center gap-1"
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type="button"
          role="radio"
          aria-checked={value === rating}
          aria-label={`${rating} out of 5 stars`}
          disabled={disabled}
          onMouseEnter={() => setHovered(rating)}
          onFocus={() => setHovered(rating)}
          onBlur={() => setHovered(0)}
          onClick={() => onChange(rating)}
          className="rounded-md p-1 transition enabled:hover:scale-110 enabled:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-default"
        >
          <Star
            size={27}
            className={`transition-colors ${rating <= activeRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
          />
        </button>
      ))}
      <span className="ml-2 min-w-16 text-xs font-semibold text-gray-600">
        {value ? `${value} / 5` : 'Choose'}
      </span>
    </div>
  );
}

function ReviewCategory({
  icon: Icon,
  title,
  description,
  rating,
  feedback,
  onRatingChange,
  onFeedbackChange,
  readOnly = false,
  itemLabel,
}) {
  return (
    <section className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-brand-600">
          <Icon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold text-ink">{title}</h3>
          {itemLabel && <p className="mt-0.5 truncate text-xs font-medium text-gray-500">{itemLabel}</p>}
          <p className="mt-1 text-xs leading-5 text-gray-500">{description}</p>
        </div>
        {readOnly && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 size={13} /> Rated
          </span>
        )}
      </div>

      <div className="mt-4">
        <StarPicker
          label={`${title} rating`}
          value={rating}
          onChange={onRatingChange}
          disabled={readOnly}
        />
      </div>

      <label className="mt-4 block">
        <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600">
          <MessageSquare size={14} /> Your feedback <span className="font-normal text-gray-400">(optional)</span>
        </span>
        <textarea
          value={feedback}
          onChange={(event) => onFeedbackChange(event.target.value)}
          maxLength={2000}
          rows={3}
          disabled={readOnly}
          placeholder="Share a little more about your experience..."
          className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:bg-gray-50 disabled:text-gray-500"
        />
        <span className="mt-1 block text-right text-[11px] text-gray-400">{feedback.length} / 2000</span>
      </label>
    </section>
  );
}

export default function OrderReviewForm({ order, onSubmit }) {
  const existingRestaurantReview = order.restaurantReview;
  const [form, setForm] = useState(() => ({
    restaurant: {
      rating: existingRestaurantReview?.rating || 0,
      feedback: existingRestaurantReview?.feedback || '',
    },
    platform: { rating: 0, feedback: '' },
    foodItems: Object.fromEntries(order.items.map((item) => [
      item.orderItemId,
      { rating: item.review?.rating || 0, feedback: item.review?.feedback || '' },
    ])),
  }));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const updateCategory = (category, patch) => {
    setForm((current) => ({
      ...current,
      [category]: { ...current[category], ...patch },
    }));
  };
  const updateFoodItem = (orderItemId, patch) => {
    setForm((current) => ({
      ...current,
      foodItems: {
        ...current.foodItems,
        [orderItemId]: { ...current.foodItems[orderItemId], ...patch },
      },
    }));
  };

  const canSubmit = (existingRestaurantReview || form.restaurant.rating > 0)
    && form.platform.rating > 0
    && order.items.every((item) => form.foodItems[item.orderItemId]?.rating > 0);

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit || submitting) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      const result = await onSubmit({
        restaurant: existingRestaurantReview ? null : form.restaurant,
        platform: form.platform,
        foodItems: order.items.map((item) => ({
          orderItemId: item.orderItemId,
          ...form.foodItems[item.orderItemId],
        })),
      });
      if (result?.error) setSubmitError(result.error);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'We could not submit your review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="overflow-hidden rounded-[26px] border border-orange-100/80 bg-gradient-to-br from-white via-white to-orange-50/70 p-4 shadow-[0_14px_36px_rgba(74,49,28,0.08)] sm:p-6">
      <form onSubmit={submit}>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-600">Your voice matters</p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-ink sm:text-2xl">How was your order?</h2>
            <p className="mt-1 text-sm text-gray-600">Rate the restaurant, Repeato, and every item in your order.</p>
          </div>
          <span className="rounded-full border border-orange-100 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600">
            Order #{order.id}
          </span>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <ReviewCategory
            icon={Store}
            title="Restaurant experience"
            description="How was the service and your overall experience?"
            rating={form.restaurant.rating}
            feedback={form.restaurant.feedback}
            onRatingChange={(rating) => updateCategory('restaurant', { rating })}
            onFeedbackChange={(feedback) => updateCategory('restaurant', { feedback })}
            readOnly={Boolean(existingRestaurantReview)}
          />
          <ReviewCategory
            icon={Smartphone}
            title="Repeato platform"
            description="Tell us about ordering, website usability, and your delivery experience."
            rating={form.platform.rating}
            feedback={form.platform.feedback}
            onRatingChange={(rating) => updateCategory('platform', { rating })}
            onFeedbackChange={(feedback) => updateCategory('platform', { feedback })}
          />
        </div>

        <div className="mt-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-100 text-brand-600"><UtensilsCrossed size={17} /></span>
            <div>
              <h3 className="font-bold text-ink">Rate your food</h3>
              <p className="text-xs text-gray-500">Each item gets its own rating and optional review.</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {order.items.map((item) => (
              <ReviewCategory
                key={item.orderItemId}
                icon={UtensilsCrossed}
                title={item.name}
                itemLabel={`Quantity: ${item.qty}`}
                description="How did this item taste?"
                rating={form.foodItems[item.orderItemId]?.rating || 0}
                feedback={form.foodItems[item.orderItemId]?.feedback || ''}
                onRatingChange={(rating) => updateFoodItem(item.orderItemId, { rating })}
                onFeedbackChange={(feedback) => updateFoodItem(item.orderItemId, { feedback })}
                readOnly={Boolean(item.review)}
              />
            ))}
          </div>
        </div>

        {existingRestaurantReview && (
          <p className="mt-3 text-xs text-gray-500">
            Your restaurant rating was already saved. You can still review Repeato and your food.
          </p>
        )}
        {submitError && <p className="mt-3 text-sm font-medium text-red-600" role="alert">{submitError}</p>}
        <div className="mt-5 flex flex-col-reverse gap-3 border-t border-orange-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gray-500">Ratings are final once submitted.</p>
          <Button type="submit" icon={Send} loading={submitting} disabled={!canSubmit || submitting} className="w-full rounded-full sm:w-auto">
            Submit review
          </Button>
        </div>
      </form>
    </Card>
  );
}
