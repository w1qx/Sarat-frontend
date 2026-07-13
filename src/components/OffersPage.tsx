"use client";

import { useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { offers } from "@/data/scenarios";
import StatusBadge from "./StatusBadge";

// Latin digits everywhere, matching the analysis page and the charts.
function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

const NUM: React.CSSProperties = { fontVariantNumeric: "tabular-nums" };

function getMatchPercentage(id: string): number {
  switch (id) {
    case "afaq":
      return 96;
    case "rushd":
      return 88;
    case "rawafid":
      return 78;
    default:
      return 80;
  }
}

// First letter of the distinctive word ("بنك أفق" → "أ", "بنك روافد" → "ر").
function getBankMonogram(name: string): string {
  const word = name.split(/\s+/).find((w) => !["بنك", "مصرف"].includes(w)) ?? name;
  return word.replace(/[ً-ْ]/g, "").charAt(0);
}

// Best-in-class markers, computed across the whole set rather than hardcoded.
const BEST_INSTALLMENT = Math.min(...offers.map((o) => o.monthlyInstallment));
const BEST_TOTAL_COST = Math.min(...offers.map((o) => o.totalCost));

const SORT_OPTIONS = [
  { value: "compatibility", label: "الأكثر ملاءمة" },
  { value: "lowest-installment", label: "أقل قسط شهري" },
  { value: "lowest-cost", label: "الأقل كلفة إجمالية" },
] as const;

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function MatchMeter({ percent, size = "sm" }: { percent: number; size?: "sm" | "lg" }) {
  return (
    <div className={size === "lg" ? "w-44" : "w-full"}>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className={`text-text-secondary ${size === "lg" ? "text-xs" : "text-[11px]"}`}>
          نسبة الملاءمة
        </span>
        <span className={`font-bold text-navy ${size === "lg" ? "text-base" : "text-sm"}`} style={NUM}>
          {percent}%
        </span>
      </div>
      <div
        className="h-1.5 rounded-full bg-navy/10 overflow-hidden"
        role="meter"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`نسبة الملاءمة ${percent}%`}
      >
        <div className="h-full rounded-full bg-purple transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

function BestChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-safe bg-safe-bg px-1.5 py-0.5 rounded-md">
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      {label}
    </span>
  );
}

function IllustrativeNote() {
  return (
    <p className="flex items-start gap-2.5 text-xs text-text-secondary leading-relaxed border border-dashed border-border rounded-xl px-4 py-3">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="16" x2="12" y2="12" />
        <line x1="12" y1="8" x2="12.01" y2="8" />
      </svg>
      العروض المعروضة توضيحية للمقارنة فقط، وليست عروضاً حقيقية من الجهات الممولة ولا موافقة ائتمانية.
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function OffersPage() {
  const { selectedOffer, setSelectedOffer, sortBy, setSortBy } = useAppStore();
  const [editOpen, setEditOpen] = useState(false);
  const [viewingOfferId, setViewingOfferId] = useState<string | null>(null);

  useEffect(() => {
    if (!editOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editOpen]);

  const sortedOffers = [...offers].sort((a, b) => {
    if (sortBy === "lowest-installment") return a.monthlyInstallment - b.monthlyInstallment;
    if (sortBy === "lowest-cost") return a.totalCost - b.totalCost;
    return getMatchPercentage(b.id) - getMatchPercentage(a.id);
  });

  /* ---------------------------------------------------------------- */
  /* Offer detail                                                      */
  /* ---------------------------------------------------------------- */

  const offer = viewingOfferId ? offers.find((o) => o.id === viewingOfferId) : undefined;

  if (viewingOfferId && offer) {
    const matchPercent = getMatchPercentage(offer.id);
    const isSelected = selectedOffer === offer.id;

    return (
      <div className="flex-1 max-w-[1000px] mx-auto w-full px-4 py-8 space-y-6 animate-fade-in-up">
        <button
          onClick={() => setViewingOfferId(null)}
          className="inline-flex items-center gap-2 text-sm text-navy hover:text-orange font-semibold transition-colors cursor-pointer rounded-lg px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy/40"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 19 12 12 5" />
          </svg>
          العودة إلى العروض المقترحة
        </button>

        <article className="bg-white rounded-3xl border border-border shadow-[0_1px_3px_rgba(8,47,62,0.06),0_12px_32px_-16px_rgba(8,47,62,0.16)] overflow-hidden">
          {/* Header banner */}
          <header className="relative bg-gradient-to-l from-navy to-[#0d4d65] px-6 py-7 sm:px-9 sm:py-8 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-2xl font-bold border border-white/20 shrink-0">
                  {getBankMonogram(offer.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h1 className="text-2xl sm:text-3xl font-bold">{offer.name}</h1>
                    <span className="text-[11px] font-bold bg-white/15 border border-white/20 px-2.5 py-1 rounded-full">
                      {offer.badge}
                    </span>
                  </div>
                  <p className="text-white/85 text-sm">{offer.tagline}</p>
                </div>
              </div>

              <div className="sm:text-left shrink-0">
                <p className="text-xs text-white/70 mb-1.5">نسبة الملاءمة لوضعك</p>
                <p className="text-4xl font-black leading-none" style={NUM}>
                  {matchPercent}
                  <span className="text-xl font-bold">%</span>
                </p>
                <div className="mt-2 h-1.5 w-36 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full rounded-full bg-white/85" style={{ width: `${matchPercent}%` }} />
                </div>
              </div>
            </div>
          </header>

          <div className="p-6 sm:p-9 space-y-9">
            {/* KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "القسط الشهري",
                  value: fmt(offer.monthlyInstallment),
                  unit: "ريال / شهر",
                  best: offer.monthlyInstallment === BEST_INSTALLMENT ? "الأقل" : null,
                },
                { label: "معدل الربح السنوي (APR)", value: `${offer.apr}%`, unit: "شامل الرسوم", best: null },
                {
                  label: "إجمالي التكلفة الإضافية",
                  value: fmt(offer.totalCost),
                  unit: "ريال أرباح",
                  best: offer.totalCost === BEST_TOTAL_COST ? "الأقل" : null,
                },
                { label: "مدة السداد", value: String(offer.duration), unit: "سنوات", best: null },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-warm-bg rounded-2xl p-5 border border-border/60">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="text-xs text-text-secondary leading-snug">{kpi.label}</span>
                    {kpi.best && <BestChip label={kpi.best} />}
                  </div>
                  <span className="text-2xl font-extrabold text-navy block" style={NUM}>
                    {kpi.value}
                  </span>
                  <span className="text-[11px] text-text-secondary block mt-1">{kpi.unit}</span>
                </div>
              ))}
            </div>

            {/* Safety analysis + admin fees */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-4">
                <h2 className="font-bold text-navy text-base pb-2 border-b border-border">
                  تحليل الملاءمة والأمان المالي
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <StatusBadge status={offer.safetyLevel} label={offer.safetyLabel} size="md" />
                  <span className="text-xs text-text-secondary">
                    نسبة الاستقطاع من الدخل الشهري:{" "}
                    <strong className="text-navy" style={NUM}>
                      {offer.deductionRate}%
                    </strong>{" "}
                    <span className="text-text-secondary/80">(الحد الموصى به 33%)</span>
                  </span>
                </div>
                <div
                  className="h-2 rounded-full bg-navy/10 overflow-hidden"
                  role="meter"
                  aria-valuenow={offer.deductionRate}
                  aria-valuemin={0}
                  aria-valuemax={33}
                  aria-label={`نسبة الاستقطاع ${offer.deductionRate}% من حد 33%`}
                >
                  <div
                    className="h-full rounded-full bg-navy"
                    style={{ width: `${Math.min(100, (offer.deductionRate / 33) * 100)}%` }}
                  />
                </div>
                <p className="text-sm text-text-secondary leading-relaxed bg-warm-bg rounded-2xl p-5 border border-border/60">
                  {offer.insight} يترك هذا الخيار ما يقارب{" "}
                  <strong className="text-navy" style={NUM}>
                    {fmt(offer.monthlyRemaining)} ريال
                  </strong>{" "}
                  من راتبك الشهري لتغطية مصروفاتك المعيشية والادخار بعد استقطاع القسط.
                </p>
              </div>

              <div className="space-y-4">
                <h2 className="font-bold text-navy text-base pb-2 border-b border-border">الرسوم الإدارية</h2>
                <div className="bg-warm-bg rounded-2xl p-5 border border-border/60">
                  <span className="text-xs text-text-secondary block mb-1">الرسوم الإدارية المباشرة</span>
                  <span className="text-2xl font-extrabold text-navy block" style={NUM}>
                    {fmt(offer.adminFees)} <span className="text-sm font-normal text-text-secondary">ريال</span>
                  </span>
                  <span className="inline-block mt-3 text-[11px] bg-white text-text-secondary px-2.5 py-1 rounded-lg border border-border">
                    تُدفع لمرة واحدة
                  </span>
                </div>
              </div>
            </section>

            {/* Liquidity path */}
            <section className="space-y-4">
              <h2 className="font-bold text-navy text-base pb-2 border-b border-border">
                توقعات السيولة المتبقية شهرياً على مدار سنوات التمويل
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {offer.miniTimeline.map((point) => (
                  <div
                    key={point.label}
                    className="flex items-center justify-between gap-3 bg-warm-bg rounded-2xl p-5 border border-border/60"
                  >
                    <div className="min-w-0">
                      <span className="text-xs text-text-secondary block mb-1">{point.label}</span>
                      <span
                        className={`text-lg font-bold ${
                          point.status === "safe" ? "text-safe" : point.status === "caution" ? "text-caution" : "text-danger"
                        }`}
                        style={NUM}
                      >
                        {fmt(point.remaining)}{" "}
                        <span className="text-xs font-medium text-text-secondary">ريال / شهر</span>
                      </span>
                    </div>
                    <StatusBadge
                      status={point.status}
                      label={point.status === "safe" ? "آمن" : point.status === "caution" ? "حذر" : "خطر"}
                      size="sm"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* Conditions + primary action */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-border">
              <div className="space-y-3">
                <h2 className="font-bold text-navy text-base">شروط ومتطلبات الجهة التمويلية</h2>
                <ul className="space-y-2.5">
                  {offer.conditions.map((condition) => (
                    <li key={condition} className="flex items-center gap-2.5 text-sm text-text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange shrink-0" aria-hidden="true" />
                      {condition}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col justify-end gap-3">
                <button
                  onClick={() => {
                    setSelectedOffer(offer.id);
                    setViewingOfferId(null);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full min-h-[56px] py-4 rounded-2xl font-bold text-base transition-all duration-200 cursor-pointer shadow-sm active:scale-[0.99] flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    isSelected
                      ? "bg-safe hover:bg-safe/90 text-white focus-visible:outline-safe"
                      : "bg-navy hover:bg-[#0d4d65] text-white focus-visible:outline-navy"
                  }`}
                >
                  {isSelected && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                  {isSelected ? "هذا العرض مُعتمد حالياً" : "تحديد هذا العرض كخيار مفضل"}
                </button>
                <IllustrativeNote />
              </div>
            </section>
          </div>
        </article>
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Offers list                                                       */
  /* ---------------------------------------------------------------- */

  return (
    <div className="flex-1 max-w-[1200px] mx-auto w-full px-4 py-8 space-y-6">
      {/* Header */}
      <header className="animate-fade-in-up">
        <div className="flex items-center gap-3 mb-3">
          <span className="inline-flex items-center gap-1.5 bg-purple-light text-purple text-xs font-bold px-3 py-1.5 rounded-full">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 6L9 17l-5-5" />
            </svg>
            الخطوة 3 من 3 — العروض
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="w-8 h-1 rounded-full bg-purple" />
            <span className="w-8 h-1 rounded-full bg-purple" />
            <span className="w-8 h-1 rounded-full bg-purple" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-[32px] leading-snug font-bold text-navy mb-2">عروض مناسبة لوضعك</h1>
        <p className="text-text-secondary leading-relaxed max-w-2xl">
          مرتبة حسب الملاءمة وأثرها على ميزانيتك الشهرية والمسار الاقتصادي المستقبلي.
        </p>
      </header>

      {/* Summary bar */}
      <div className="bg-white rounded-2xl border border-border p-4 sm:px-5 flex flex-wrap items-center gap-2 animate-fade-in-up anim-delay-1">
        {[
          { label: "مبلغ التمويل", value: "150,000 ريال" },
          { label: "المدة المستهدفة", value: "5 سنوات" },
          { label: "الهدف", value: "الزواج" },
        ].map((item) => (
          <span
            key={item.label}
            className="inline-flex items-center gap-1.5 bg-warm-bg border border-border/60 rounded-lg px-3 py-1.5 text-xs"
          >
            <span className="text-text-secondary">{item.label}</span>
            <strong className="text-navy font-bold" style={NUM}>
              {item.value}
            </strong>
          </span>
        ))}
        <button
          onClick={() => setEditOpen(true)}
          className="ms-auto inline-flex items-center gap-1.5 text-sm text-orange hover:text-orange-hover font-semibold px-2.5 py-1.5 rounded-lg hover:bg-orange/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
          </svg>
          تعديل
        </button>
      </div>

      {/* Sort */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 animate-fade-in-up anim-delay-2" role="group" aria-label="ترتيب العروض">
        <span className="text-xs text-text-secondary shrink-0 ms-1">الترتيب حسب:</span>
        {SORT_OPTIONS.map((opt) => {
          const active = sortBy === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              aria-pressed={active}
              className={`shrink-0 px-4 py-2 rounded-full text-sm min-h-[40px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy/40 ${
                active
                  ? "bg-navy text-white font-semibold shadow-sm"
                  : "bg-white border border-border text-text-secondary hover:border-navy/30 hover:text-navy"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sortedOffers.map((offer, i) => {
          const matchPercent = getMatchPercentage(offer.id);
          const isSelected = selectedOffer === offer.id;
          return (
            <button
              key={offer.id}
              type="button"
              onClick={() => setViewingOfferId(offer.id)}
              aria-label={`${offer.name} — ${offer.badge}. القسط ${fmt(offer.monthlyInstallment)} ريال شهرياً، نسبة الملاءمة ${matchPercent}%. عرض التفاصيل الكاملة.`}
              className={`group w-full min-w-0 text-right bg-white rounded-3xl border overflow-hidden cursor-pointer flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_1px_3px_rgba(8,47,62,0.06),0_16px_32px_-20px_rgba(8,47,62,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy animate-fade-in-up ${
                i === 1 ? "anim-delay-1" : i === 2 ? "anim-delay-2" : ""
              } ${isSelected ? "border-safe ring-1 ring-safe/40" : "border-border hover:border-navy/30"}`}
            >
              {/* Head */}
              <div className="w-full min-w-0 p-5 pb-4 border-b border-border/60 bg-warm-bg/40">
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-navy/5 text-navy font-bold flex items-center justify-center text-base shrink-0">
                      {getBankMonogram(offer.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-navy text-base leading-tight truncate">{offer.name}</h3>
                      <p className="text-xs text-text-secondary mt-0.5 truncate">{offer.tagline}</p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 whitespace-nowrap ${
                      isSelected ? "bg-safe-bg text-safe" : "bg-purple-light text-purple"
                    }`}
                  >
                    {isSelected ? "معتمد" : offer.badge}
                  </span>
                </div>
                <MatchMeter percent={matchPercent} />
              </div>

              {/* Metrics */}
              <div className="w-full min-w-0 p-5 flex-1 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <span className="text-[11px] text-text-secondary block mb-1">القسط الشهري</span>
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                      <p className="text-xl font-extrabold text-navy whitespace-nowrap" style={NUM}>
                        {fmt(offer.monthlyInstallment)}{" "}
                        <span className="text-[11px] font-normal text-text-secondary">ريال</span>
                      </p>
                      {offer.monthlyInstallment === BEST_INSTALLMENT && <BestChip label="الأقل" />}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-text-secondary block mb-1">معدل الربح (APR)</span>
                    <p className="text-xl font-extrabold text-navy whitespace-nowrap" style={NUM}>
                      {offer.apr}%
                    </p>
                  </div>
                </div>

                <dl className="mt-auto pt-3 border-t border-border/60 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <dt className="flex items-center flex-wrap gap-x-1.5 gap-y-1 text-text-secondary min-w-0">
                      <span className="truncate">التكلفة الإضافية</span>
                      {offer.totalCost === BEST_TOTAL_COST && <BestChip label="الأقل" />}
                    </dt>
                    <dd className="font-bold text-navy shrink-0 whitespace-nowrap" style={NUM}>
                      {fmt(offer.totalCost)} ريال
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <dt className="text-text-secondary min-w-0 truncate">نسبة الاستقطاع</dt>
                    <dd className="font-bold text-navy shrink-0 whitespace-nowrap" style={NUM}>
                      {offer.deductionRate}%
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Foot */}
              <div className="w-full min-w-0 px-5 py-4 bg-warm-bg/40 border-t border-border/60 flex flex-wrap items-center justify-between gap-x-2 gap-y-2.5">
                <StatusBadge status={offer.safetyLevel} label={offer.safetyLabel} size="sm" />
                <span className="text-xs font-bold text-orange flex items-center gap-1 shrink-0 whitespace-nowrap group-hover:gap-1.5 transition-all">
                  التفاصيل الكاملة
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                  </svg>
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <IllustrativeNote />

      {/* Edit drawer */}
      {editOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={() => setEditOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تعديل التمويل"
            className="absolute top-0 left-0 h-full w-full max-w-md bg-white shadow-2xl overflow-y-auto animate-slide-in-start sm:rounded-r-2xl"
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-border px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-navy">تعديل التمويل</h3>
                <p className="text-[11px] text-text-secondary">تُحدَّث العروض فور الحفظ</p>
              </div>
              <button
                onClick={() => setEditOpen(false)}
                aria-label="إغلاق"
                className="p-2 hover:bg-warm-bg rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy/40"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {[
                  { label: "مبلغ التمويل", value: "150,000", unit: "ريال" },
                  { label: "مدة التمويل", value: "5", unit: "سنوات" },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="block text-sm font-medium text-navy mb-1.5">{field.label}</label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        defaultValue={field.value}
                        className="w-full bg-warm-bg border border-border rounded-xl ps-4 pe-16 py-3 text-navy font-semibold transition-colors focus:outline-none focus:border-purple/50 focus:ring-2 focus:ring-purple/20 focus:bg-white min-h-[44px]"
                        style={NUM}
                      />
                      <span className="absolute end-4 top-1/2 -translate-y-1/2 text-sm text-text-secondary pointer-events-none">
                        {field.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setEditOpen(false)}
                className="w-full mt-6 bg-orange hover:bg-orange-hover active:scale-[0.99] text-white font-semibold py-3.5 rounded-2xl transition-all duration-150 min-h-[48px] cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                تحديث العروض
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
