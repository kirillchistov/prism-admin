// src/components/views/ReviewsView.tsx
import type { FC } from "react";

interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  status: "unreplied" | "replied";
}

const reviews: Review[] = [
  {
    id: "r1",
    author: "Anna",
    rating: 5,
    text: "Great service, friendly staff and quick visit.",
    status: "unreplied",
  },
  {
    id: "r2",
    author: "Maxim",
    rating: 4,
    text: "Everything was good, but waiting time was a bit long.",
    status: "unreplied",
  },
];

const ReviewsView: FC = () => {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-4 pt-2">
        <div className="text-xs text-slate-500">Reviews</div>
        <div className="text-sm font-semibold text-slate-800">
          Reply in one tap
        </div>
      </div>

      <div className="mt-3 flex-1 space-y-2 overflow-auto px-3 pb-2">
        {reviews.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-semibold text-slate-800">
                {r.author}
              </div>
              <div className="flex items-center gap-0.5 text-[10px] text-amber-500">
                {"★".repeat(r.rating)}
              </div>
            </div>
            <div className="mt-1 text-[11px] text-slate-700">{r.text}</div>
            <button
              type="button"
              className="mt-2 rounded-full bg-white px-3 py-1 text-[10px] font-medium text-indigo-600"
            >
              Generate AI reply
            </button>
          </div>
        ))}
      </div>

      <div className="px-3 pb-3 pt-1">
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full bg-indigo-600 text-xs font-medium text-white"
        >
          Bulk reply to 5 reviews
        </button>
      </div>
    </div>
  );
};

export default ReviewsView;
