// src/components/views/GMBPostView.tsx
import type { FC } from "react";

const GMBPostView: FC = () => {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-4 pt-2">
        <div className="text-xs text-slate-500">Google Business</div>
        <div className="text-sm font-semibold text-slate-800">
          Keep your listing fresh
        </div>
      </div>

      <div className="mt-3 px-3">
        <div className="text-xs font-medium text-slate-700">
          Suggested update
        </div>
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
          "This week only: 15% off services for returning customers. Book your
          visit today and skip the wait."
        </div>
      </div>

      <div className="mt-4 px-3">
        <div className="text-xs font-medium text-slate-700">Photo hints</div>
        <ul className="mt-2 space-y-1 text-[11px] text-slate-600">
          <li>• Add 2–3 bright, close-up photos of your service.</li>
          <li>• Show your team to build local trust.</li>
          <li>• Capture your storefront with clear signage.</li>
        </ul>
      </div>

      <div className="mt-auto space-y-2 px-3 pb-3 pt-2">
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full bg-indigo-600 text-xs font-medium text-white"
        >
          Create GMB post
        </button>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-800"
        >
          Copy text only
        </button>
      </div>
    </div>
  );
};

export default GMBPostView;
