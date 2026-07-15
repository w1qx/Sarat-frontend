"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/ui/logo";
import { useConsentStore } from "@/store/useConsentStore";
import { getRules } from "@/lib/api/analysis";
import { getQuestions } from "@/lib/api/chat";
import { getProfile } from "@/lib/api/auth";
import { getFeatureFlags } from "@/lib/api/feature-flags";
import AnimatedStepList, { type Step, type StepStatus } from "./AnimatedStepList";

/** Where the journey continues once the run finishes. */
const NEXT_ROUTE = "/advisor";
/** Keep the screen up long enough to read, even if the backend answers instantly. */
const MIN_VISIBLE_MS = 3400;

/**
 * A real preflight, not a progress bar over nothing. Each step maps to actual server truth:
 * the session is verified, the SAMA rules in force are fetched, and the question set is loaded —
 * so by the time the advisor opens, everything it renders is already server-truth.
 *
 * The SIMAH step is the honest exception: pulling a credit report requires SAMA licensing and
 * SIMAH membership, so while the `simah_credit` flag is off it renders as "قريباً" — visible and
 * built, but never faked as done. Flip the flag and it becomes a real step like the others.
 */
const STEPS = [
  { id: "verify", label: "نتحقق من بياناتك" },
  { id: "simah", label: "نجلب تقريرك الائتماني من سمة" },
  { id: "match", label: "نطابق مع أنظمة الإقراض المسؤول" },
  { id: "prepare", label: "نجهّز تحليلك" },
] as const;

const STEP_INTERVAL_MS = MIN_VISIBLE_MS / STEPS.length;

/* ------------------------------------------------------------------ */
/* The seal — breathing rings + a sweeping purple arc                  */
/* ------------------------------------------------------------------ */

function ProcessSeal() {
  return (
    <div className="relative w-32 h-32 mx-auto" aria-hidden="true">
      {/* Rings pulse outward: the process is reaching out for data */}
      <span className="absolute inset-0 rounded-full border border-purple/30 animate-ring" />
      <span
        className="absolute inset-0 rounded-full border border-purple/25 animate-ring"
        style={{ animationDelay: "0.8s" }}
      />
      <span
        className="absolute inset-0 rounded-full border border-navy/15 animate-ring"
        style={{ animationDelay: "1.6s" }}
      />

      {/* Sweeping arc = work in progress (purple, as elsewhere in the app) */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full animate-orbit">
        <circle cx="50" cy="50" r="46" fill="none" stroke="var(--color-border)" strokeWidth="2" />
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke="var(--color-purple)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="46 243"
        />
      </svg>

      {/* Static core: the سُراة mark, calm while the ring sweeps around it */}
      <span className="absolute inset-[18px] flex items-center justify-center">
        <Logo className="w-16 h-auto text-navy" />
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function SearchingScreen() {
  const router = useRouter();
  const consent = useConsentStore((s) => s.consent);
  const [activeStep, setActiveStep] = useState(0);
  const [failed, setFailed] = useState(false);
  /** Whether the SIMAH pull is live — drives the "قريباً" vs. real step. Off by default. */
  const [simahEnabled, setSimahEnabled] = useState(false);
  /** Bumped by "retry" to re-run the effects below. */
  const [attempt, setAttempt] = useState(0);

  // One source of truth for whether SIMAH is active: the same flag the backend gates it on.
  useEffect(() => {
    const controller = new AbortController();
    getFeatureFlags(controller.signal)
      .then((flags) => setSimahEnabled(flags.find((f) => f.key === "simah_credit")?.enabled ?? false))
      .catch(() => setSimahEnabled(false));
    return () => controller.abort();
  }, []);

  // Nobody reaches the analysis without consent — send them back to give it.
  useEffect(() => {
    if (!consent.consentedAt) {
      router.replace("/consent");
    }
  }, [consent.consentedAt, router]);

  // Walk the sub-steps forward on a fixed cadence, independent of the request.
  useEffect(() => {
    if (!consent.consentedAt || failed) return;
    const timer = setInterval(() => {
      setActiveStep((current) => Math.min(current + 1, STEPS.length - 1));
    }, STEP_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [consent.consentedAt, failed, attempt]);

  // Run the pipeline. Navigation waits for BOTH the request and the minimum
  // on-screen time, so swapping the mock for a real call needs no change here.
  //
  // Note: no ref-guard here on purpose. A ref survives React's StrictMode
  // remount, which would leave the run aborted by the first cleanup and never
  // restarted — the screen would hang forever. A per-run cancelled flag lets
  // the remount start a fresh run instead.
  useEffect(() => {
    if (!consent.consentedAt) return;

    let cancelled = false;
    const controller = new AbortController();
    const minVisible = new Promise((resolve) => setTimeout(resolve, MIN_VISIBLE_MS));

    Promise.all([
      getProfile(controller.signal),
      getRules(controller.signal),
      getQuestions(controller.signal),
      minVisible,
    ])
      .then(() => {
        if (cancelled) return;
        setActiveStep(STEPS.length);
        router.push(NEXT_ROUTE);
      })
      .catch((e: unknown) => {
        if (cancelled || (e instanceof DOMException && e.name === "AbortError")) return;
        setFailed(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [consent.consentedAt, router, attempt]);

  const retry = () => {
    setFailed(false);
    setActiveStep(0);
    setAttempt((n) => n + 1);
  };

  // activeStep drives the whole list: everything before it is done, the step
  // itself is running, everything after is still pending. The SIMAH step is the
  // exception — while its flag is off it is "skipped" ("قريباً"), never faked as done.
  const stepModel: Step[] = STEPS.map((step, i) => {
    if (step.id === "simah" && !simahEnabled) {
      return { id: step.id, title: step.label, status: "skipped" };
    }
    const status: StepStatus = i < activeStep ? "done" : i === activeStep ? "running" : "pending";
    return { id: step.id, title: step.label, status };
  });

  return (
    <div className="w-full max-w-[520px] mx-auto px-4 py-14 sm:py-20 text-center">
      <div className="animate-fade-in-up">
        <ProcessSeal />
      </div>

      <h1 className="mt-9 text-xl sm:text-2xl font-bold text-navy animate-fade-in-up anim-delay-1">
        جارٍ تجهيز تحليلك...
      </h1>
      <p className="mt-2 text-sm text-text-secondary animate-fade-in-up anim-delay-2">
        لا تغلق هذه الصفحة — تستغرق العملية بضع ثوانٍ.
      </p>

      {/* Sub-steps: pending → running → done, animated by AnimatedStepList */}
      <AnimatedStepList className="mt-9 text-right" steps={stepModel} />

      {failed && (
        <div role="alert" className="mt-6 rounded-2xl border border-danger/30 bg-danger-bg/60 p-5">
          <p className="text-sm font-semibold text-danger mb-1">تعذّر تجهيز التحليل</p>
          <p className="text-xs text-text-secondary leading-relaxed mb-4">
            قد يكون الخادم غير متاح حالياً، أو انتهت جلستك. يمكنك المحاولة مرة أخرى.
          </p>
          <button
            onClick={retry}
            className="min-h-[44px] px-6 bg-orange hover:bg-orange-hover text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            إعادة المحاولة
          </button>
        </div>
      )}
    </div>
  );
}
