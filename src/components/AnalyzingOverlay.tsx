"use client";

import { useState, useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Logo } from "@/components/ui/logo";

const steps = [
  "نحسب قدرتك المالية الحالية",
  "نختبر أثر تغير المصروفات",
  "نبني السيناريو المتوقع",
  "نقارن مستوى المخاطر",
];

const STEP_MS = 800;
/** Beat after the last step ticks green, so the run reads as finished. */
const HOLD_MS = 700;

export default function AnalyzingOverlay() {
  const { setIsAnalyzing, setStep } = useAppStore();
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    // The overlay owns its own completion. This used to be a setTimeout inside
    // ConversationPage — but showing this overlay unmounts ConversationPage, so
    // the analysis could never hand off, and the screen sat here forever.
    const timers = steps.map((_, i) =>
      setTimeout(() => setActiveStep(i), i * STEP_MS)
    );

    timers.push(
      setTimeout(() => {
        setActiveStep(steps.length); // every step checked
        setIsAnalyzing(false);
        setStep(2);
      }, steps.length * STEP_MS + HOLD_MS)
    );

    return () => timers.forEach(clearTimeout);
  }, [setIsAnalyzing, setStep]);

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div
        className="max-w-md w-full text-center"
        role="status"
        aria-live="polite"
        aria-label="جارٍ تحليل قرارك"
      >
        <div className="w-16 h-16 rounded-full bg-navy flex items-center justify-center mx-auto mb-8 shadow-sm">
          <Logo className="w-11 h-11 text-white" />
        </div>

        <h2 className="text-xl font-bold text-navy mb-6">جارٍ تحليل قرارك...</h2>

        <div className="space-y-2 text-right">
          {steps.map((step, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 px-4 py-3 rounded-[20px] transition-all duration-500 ${
                i <= activeStep ? "bg-white border border-border" : "opacity-30"
              }`}
            >
              {i < activeStep ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-safe)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : i === activeStep ? (
                <div className="w-4 h-4 rounded-full border-2 border-purple animate-pulse-gentle" />
              ) : (
                <div className="w-4 h-4 rounded-full border-2 border-border" />
              )}
              <span
                className={`text-sm ${
                  i <= activeStep ? "text-navy font-medium" : "text-text-secondary"
                }`}
              >
                {step}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
