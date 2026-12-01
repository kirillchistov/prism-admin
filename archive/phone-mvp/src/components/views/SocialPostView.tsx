// src/components/views/SocialPostView.tsx
import type { FC } from "react";

type Platform = "facebook" | "instagram" | "tiktok";

const SocialPostView: FC = () => {
  const platforms: Platform[] = ["facebook", "instagram", "tiktok"];

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-4 pt-2">
        <div className="text-xs text-slate-500">AI Social</div>
        <div className="text-sm font-semibold text-slate-800">
          Generate post in 1 tap
        </div>
      </div>

      <div className="mt-3 flex gap-2 px-3">
        {platforms.map((p) => (
          <button
            key={p}
            type="button"
            className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] capitalize text-slate-700"
          >
            {p}
          </button>
        ))}
      </div>

      <div className="mt-4 px-3">
        <div className="text-xs font-medium text-slate-700">Post draft</div>
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
          Spotlight your weekday special with a friendly, local tone. Mention
          limited slots and invite people to book via call or message.
        </div>
      </div>

      <div className="mt-auto space-y-2 px-3 pb-3 pt-2">
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full bg-indigo-600 text-xs font-medium text-white"
        >
          Regenerate with AI
        </button>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-800"
        >
          Post to socials
        </button>
      </div>
    </div>
  );
};

export default SocialPostView;
