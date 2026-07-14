"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { DashboardData } from "@shared/types";
import { getDashboard } from "@/lib/api/dashboard";
import HealthGauge from "./HealthGauge";
import ApplicationsSection from "./ApplicationsSection";
import PastAnalysesSection from "./PastAnalysesSection";

/* ------------------------------------------------------------------ */
/* Loading skeleton — reserves the real layout so nothing jumps in     */
/* ------------------------------------------------------------------ */

function DashboardSkeleton() {
  return (
    <div className="space-y-8 animate-pulse-gentle" aria-hidden="true">
      <div className="h-[264px] rounded-[15px] border border-border bg-white" />
      <div>
        <div className="h-4 w-32 rounded bg-border/70 mb-4" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-[196px] rounded-[15px] border border-border bg-white" />
          <div className="h-[196px] rounded-[15px] border border-border bg-white" />
        </div>
      </div>
      <div>
        <div className="h-4 w-32 rounded bg-border/70 mb-4" />
        <div className="h-[216px] rounded-[15px] border border-border bg-white" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function DashboardScreen() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // No ref-guard: a StrictMode remount must be able to start a fresh load.
    let cancelled = false;
    const controller = new AbortController();

    // TODO(backend): swap getDashboard() for the real GET /dashboard, or move
    // this to TanStack Query once the API is live (caching + retries for free).
    getDashboard(controller.signal)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((e: unknown) => {
        if (cancelled || (e instanceof DOMException && e.name === "AbortError")) return;
        setFailed(true);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setData(null);
    setAttempt((n) => n + 1);
  }, []);

  return (
    <div className="flex-1 w-full max-w-[1000px] mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 animate-fade-in-up">
        <div>
          <h1 className="text-2xl sm:text-[32px] leading-snug font-bold text-navy mb-2">لوحتك المالية</h1>
          <p className="text-text-secondary leading-relaxed max-w-xl">
            وضعك المالي الحالي، وطلبات التمويل التي قدّمتها، وتحليلاتك السابقة — في مكان واحد.
          </p>
        </div>
        <Link
          href="/advisor"
          className="inline-flex items-center justify-center gap-2 shrink-0 min-h-[48px] px-6 bg-orange hover:bg-orange-hover text-white font-semibold rounded-[15px] shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          تحليل جديد
        </Link>
      </header>

      {failed ? (
        <div role="alert" className="rounded-[15px] border border-danger/30 bg-danger-bg/60 p-6 text-center">
          <p className="text-sm font-semibold text-danger mb-1">تعذّر تحميل لوحتك</p>
          <p className="text-xs text-text-secondary leading-relaxed mb-4">
            قد يكون الاتصال متعذّراً حالياً. يمكنك المحاولة مرة أخرى.
          </p>
          <button
            onClick={retry}
            className="min-h-[44px] px-6 bg-orange hover:bg-orange-hover text-white text-sm font-semibold rounded-[15px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : !data ? (
        <>
          <p className="sr-only" aria-live="polite">
            جارٍ تحميل لوحتك المالية…
          </p>
          <DashboardSkeleton />
        </>
      ) : (
        <div className="space-y-8">
          <div className="animate-fade-in-up">
            {/* The indicator is derived from the user's latest analysis, so a brand-new
                account genuinely has none — show that instead of inventing a score. */}
            {data.indicator ? (
              <HealthGauge indicator={data.indicator} />
            ) : (
              <section className="bg-white rounded-[15px] border border-dashed border-border p-8 text-center">
                <p className="text-sm font-semibold text-navy mb-1">لا يوجد مؤشر بعد</p>
                <p className="text-xs text-text-secondary leading-relaxed mb-4">
                  مؤشر صحتك المالية يُحسب من آخر تحليل أجريته. ابدأ تحليلك الأول ليظهر هنا.
                </p>
                <Link
                  href="/advisor"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 bg-orange hover:bg-orange-hover text-white text-sm font-semibold rounded-full transition-colors"
                >
                  ابدأ تحليلاً جديداً
                </Link>
              </section>
            )}
          </div>
          <div className="animate-fade-in-up anim-delay-1">
            <ApplicationsSection applications={data.applications} />
          </div>
          <div className="animate-fade-in-up anim-delay-2">
            <PastAnalysesSection analyses={data.pastAnalyses} />
          </div>
        </div>
      )}
    </div>
  );
}
