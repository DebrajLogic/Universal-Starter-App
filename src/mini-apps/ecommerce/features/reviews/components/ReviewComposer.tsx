import { StarRating } from "./StarRating";

export function ReviewComposer({
  rating,
  body,
  busy = false,
  onRatingChange,
  onBodyChange,
  onSubmit,
  onCancel,
  submitLabel = "Submit review",
}: {
  rating: number;
  body: string;
  busy?: boolean;
  onRatingChange: (rating: number) => void;
  onBodyChange: (body: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
  submitLabel?: string;
}) {
  return <section className="rounded-xl border border-color_3 bg-color_1 p-4">
    <p className="text-sm font-semibold">Your review</p>
    <div className="mt-3 flex items-center gap-3">
      <div className="flex gap-1" role="group" aria-label="Choose a rating">
        {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" disabled={busy} onClick={() => onRatingChange(value)} aria-label={value + " stars"} aria-pressed={rating === value} className="rounded-sm focus:outline-none focus:ring-2 focus:ring-color_6"><span className="sr-only">{value} stars</span><span className={value <= rating ? "text-amber-500" : "text-color_5"}>★</span></button>)}
      </div>
      <StarRating rating={rating} />
    </div>
    <textarea value={body} onChange={e => onBodyChange(e.target.value)} maxLength={1000} rows={4} disabled={busy} placeholder="Share what worked well..." className="mt-3 w-full rounded-lg border border-color_3 bg-color_2 p-3 text-sm disabled:opacity-60" />
    <div className="mt-3 flex justify-end gap-2">
      <button type="button" onClick={onCancel} disabled={busy} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold">Cancel</button>
      <button type="button" onClick={onSubmit} disabled={busy || !body.trim()} className="rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : submitLabel}</button>
    </div>
  </section>;
}
