// src/components/views/CampaignView.tsx
import type { FC } from "react";

interface CampaignStep {
  id: number;
  label: string;
  completed?: boolean;
}

const steps: CampaignStep[] = [
  { id: 1, label: "Choose goal", completed: true },
  { id: 2, label: "Set audience" },
  { id: 3, label: "Budget & dates" },
  { id: 4, label: "Review & launch" },
];

const CampaignView: FC = () => {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="px-4 pt-2">
        <div className="text-xs text-slate-500">Smart Campaigns</div>
        <div className="text-sm font-semibold text-slate-800">
          Launch in under 2 minutes
        </div>
      </div>

      <div className="mt-3 px-3">
        <div className="text-xs font-medium text-slate-700">
          Guided setup
        </div>
        <div className="mt-2 space-y-2">
          {steps.map((step) => (
            <div
              key={step.id}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <div
                className={[
                  "flex h-5 w-5 items-center justify-center rounded-full text-[11px]",
                  step.completed
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-700",
                ].join(" ")}
              >
                {step.id}
              </div>
              <div className="flex-1 text-[11px] text-slate-700">
                {step.label}
              </div>
              {step.completed && (
                <span className="text-[10px] text-emerald-600">Done</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 px-3">
        <div className="text-xs font-medium text-slate-700">
          AI campaign summary
        </div>
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
          "Reach nearby residents aged 25–55 who searched for your service in
          the last 30 days. Optimize for calls and messages."
        </div>
      </div>

      <div className="mt-auto space-y-2 px-3 pb-3 pt-2">
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full bg-indigo-600 text-xs font-medium text-white"
        >
          Continue setup
        </button>
        <button
          type="button"
          className="flex h-9 w-full items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-medium text-slate-800"
        >
          Ask AI to optimize
        </button>
      </div>
    </div>
  );
};

export default CampaignView;
