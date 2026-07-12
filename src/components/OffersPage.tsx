"use client";

import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { offers } from "@/data/scenarios";
import StatusBadge from "./StatusBadge";

function fmt(n: number): string {
  return n.toLocaleString("ar-SA");
}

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

function getBankLogo(name: string): string {
  if (name.includes("أفق")) return "أ";
  if (name.includes("رُشد") || name.includes("رشد")) return "ر";
  return "و";
}

export default function OffersPage() {
  const { selectedOffer, setSelectedOffer, sortBy, setSortBy } = useAppStore();
  const [editOpen, setEditOpen] = useState(false);
  const [viewingOfferId, setViewingOfferId] = useState<string | null>(null);

  const sortedOffers = [...offers].sort((a, b) => {
    if (sortBy === "lowest-installment") return a.monthlyInstallment - b.monthlyInstallment;
    if (sortBy === "lowest-cost") return a.totalCost - b.totalCost;
    return 0;
  });

  // Handle back to listing
  if (viewingOfferId) {
    const offer = offers.find((o) => o.id === viewingOfferId);
    if (!offer) {
      setViewingOfferId(null);
      return null;
    }
    const matchPercent = getMatchPercentage(offer.id);

    return (
      <div className="flex-1 max-w-[900px] mx-auto w-full px-4 py-8 space-y-6 animate-fade-in-up">
        {/* Back navigation */}
        <button
          onClick={() => setViewingOfferId(null)}
          className="flex items-center gap-2 text-sm text-[#082F3E] hover:text-[#C96F49] font-semibold transition-colors"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 19 12 12 5" />
          </svg>
          العودة إلى العروض المقترحة
        </button>

        {/* Detailed Page Container */}
        <div className="bg-white rounded-3xl border border-border shadow-sm overflow-hidden">
          
          {/* Header Banner */}
          <div className="bg-gradient-to-l from-[#082F3E] to-[#0d4d65] p-6 sm:p-8 text-white relative">
            <div className="absolute top-6 left-6 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-2xl flex items-center gap-2 border border-white/10">
              <span className="text-xs text-white/80">نسبة الملاءمة:</span>
              <span className="text-lg font-black text-amber-300">{matchPercent}%</span>
            </div>
            
            <div className="flex items-center gap-4 mb-3">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-xl font-bold border border-white/20">
                {getBankLogo(offer.name)}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{offer.name}</h1>
                <p className="text-white/85 text-sm mt-0.5">{offer.tagline}</p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Key Performance Indicators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-warm-bg rounded-2xl p-4 border border-neutral-100">
                <span className="text-xs text-text-secondary block mb-1">القسط الشهري</span>
                <span className="text-xl font-extrabold text-navy">{fmt(offer.monthlyInstallment)}</span>
                <span className="text-[10px] text-text-secondary block mt-0.5">ريال / شهر</span>
              </div>
              <div className="bg-warm-bg rounded-2xl p-4 border border-neutral-100">
                <span className="text-xs text-text-secondary block mb-1">معدل الربح السنوي (APR)</span>
                <span className="text-xl font-extrabold text-navy">{offer.apr}%</span>
                <span className="text-[10px] text-text-secondary block mt-0.5">شامل الرسوم الإضافية</span>
              </div>
              <div className="bg-warm-bg rounded-2xl p-4 border border-neutral-100">
                <span className="text-xs text-text-secondary block mb-1">إجمالي التكلفة الإضافية</span>
                <span className="text-xl font-extrabold text-navy">{fmt(offer.totalCost)}</span>
                <span className="text-[10px] text-text-secondary block mt-0.5">ريال فوائد وأرباح</span>
              </div>
              <div className="bg-warm-bg rounded-2xl p-4 border border-neutral-100">
                <span className="text-xs text-text-secondary block mb-1">مدة السداد</span>
                <span className="text-xl font-extrabold text-navy">{offer.duration}</span>
                <span className="text-[10px] text-text-secondary block mt-0.5">سنوات متتالية</span>
              </div>
            </div>

            {/* Safety & Action Center */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="md:col-span-2 space-y-4">
                <h3 className="font-bold text-navy text-[16px] border-b pb-2">تحليل الملاءمة والأمان المالي</h3>
                <div className="flex items-center gap-3">
                  <StatusBadge status={offer.safetyLevel} label={offer.safetyLabel} size="md" />
                  <span className="text-xs text-text-secondary">نسبة الاستقطاع من الدخل الشهري: <strong className="text-navy">{offer.deductionRate}%</strong></span>
                </div>
                <p className="text-sm text-text-secondary leading-relaxed bg-[#F7F5F2] rounded-2xl p-4 border border-neutral-100/60">
                  {offer.insight} يترك هذا الخيار ما يقارب <strong className="text-navy">{fmt(offer.monthlyRemaining)} ريال</strong> من راتبك الشهري لتغطية مصروفاتك المعيشية والادخار بعد استقطاع القسط.
                </p>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-navy text-[16px] border-b pb-2">الرسوم الإدارية</h3>
                <div className="bg-warm-bg rounded-2xl p-4 border border-neutral-100/60 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-text-secondary block">الرسوم الإدارية المباشرة</span>
                    <span className="text-[16px] font-bold text-navy mt-1 block">{fmt(offer.adminFees)} ريال</span>
                  </div>
                  <div className="text-xs bg-white text-text-secondary px-2.5 py-1 rounded-xl border">تدفع لمرة واحدة</div>
                </div>
              </div>
            </div>

            {/* Expected Financial Path Track */}
            <div className="space-y-4 pt-2">
              <h3 className="font-bold text-navy text-[16px] border-b pb-2">توقعات السيولة المتبقية شهرياً على مدار سنوات التمويل</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {offer.miniTimeline.map((point, i) => (
                  <div key={i} className="flex items-center justify-between bg-warm-bg rounded-2xl p-4 border border-neutral-100/60">
                    <div>
                      <span className="text-xs text-text-secondary block mb-1">المسار المتوقع: {point.label}</span>
                      <span className={`text-[16px] font-bold ${point.status === "safe" ? "text-safe" : point.status === "caution" ? "text-caution" : "text-danger"}`}>
                        {fmt(point.remaining)} ريال / شهر
                      </span>
                    </div>
                    <span className={`w-2.5 h-2.5 rounded-full ${point.status === "safe" ? "bg-safe animate-pulse" : point.status === "caution" ? "bg-caution" : "bg-danger"}`} />
                  </div>
                ))}
              </div>
            </div>

            {/* Requirements & Action */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100">
              <div className="space-y-3">
                <h4 className="font-bold text-navy text-sm">شروط ومتطلبات الجهة التمويلية:</h4>
                <ul className="space-y-2">
                  {offer.conditions.map((condition, index) => (
                    <li key={index} className="flex items-center gap-2 text-xs text-text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C96F49]" />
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
                  className={`w-full py-4 rounded-2xl font-bold text-sm transition-colors text-center shadow-sm ${
                    selectedOffer === offer.id
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                      : "bg-[#082F3E] hover:bg-[#0d4d65] text-white"
                  }`}
                >
                  {selectedOffer === offer.id ? "العرض معتمد ومختار حالياً" : "تحديد هذا العرض كخيار مفضل"}
                </button>
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-[1200px] mx-auto w-full px-4 py-6 space-y-5">
      {/* Header */}
      <div className="animate-fade-in-up">
        <p className="text-sm text-purple font-medium mb-1">الخطوة 3 من 3</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy mb-1">
          عروض مناسبة لوضعك
        </h1>
        <p className="text-sm text-text-secondary">
          مرتبة حسب الملاءمة وأثرها على ميزانيتك الشهرية والمسار الاقتصادي المستقبلي.
        </p>
      </div>

      {/* Summary bar */}
      <div className="bg-white rounded-xl border border-border px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
        <span className="text-text-secondary">
          مبلغ التمويل: <strong className="text-navy">150,000</strong> ريال
        </span>
        <span className="text-border">|</span>
        <span className="text-text-secondary">
          المدة المستهدفة: <strong className="text-navy">5</strong> سنوات
        </span>
        <span className="text-border">|</span>
        <span className="text-text-secondary">الهدف: الزواج</span>
        <button
          onClick={() => setEditOpen(true)}
          className="mr-auto text-orange hover:text-orange-hover text-xs font-medium transition-colors"
        >
          تعديل
        </button>
      </div>

      {/* Sort Options */}
      <div className="flex items-center gap-1.5 text-sm overflow-x-auto">
        {[
          { value: "compatibility", label: "الأكثر ملاءمة" },
          { value: "lowest-installment", label: "أقل قسط شهري" },
          { value: "lowest-cost", label: "الأقل كلفة إجمالية" },
        ].map((opt) => (
          <button
            key={opt.value}
            onClick={() => setSortBy(opt.value)}
            className={`flex-shrink-0 px-3.5 py-1.5 rounded-full transition-colors min-h-[32px] text-xs ${
              sortBy === opt.value
                ? "bg-navy text-white font-medium shadow-sm"
                : "bg-white border border-border text-text-secondary hover:border-navy/20"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Grid Layout of simplified cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {sortedOffers.map((offer) => {
          const matchPercent = getMatchPercentage(offer.id);
          return (
            <div
              key={offer.id}
              onClick={() => setViewingOfferId(offer.id)}
              className="group bg-white rounded-3xl border border-border hover:border-[#082F3E]/40 hover:shadow-md cursor-pointer transition-all flex flex-col justify-between overflow-hidden"
            >
              {/* Card top banner with Match percentage */}
              <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-navy/5 text-navy font-bold flex items-center justify-center text-sm">
                    {getBankLogo(offer.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-navy text-sm">{offer.name}</h3>
                    <p className="text-[10px] text-text-secondary">{offer.tagline}</p>
                  </div>
                </div>
                
                {/* Match Score Gauge indicator */}
                <div className="flex items-center gap-1 bg-[#F5EFEB] px-2.5 py-1 rounded-xl border border-neutral-200/40">
                  <span className="text-[10px] text-text-secondary">الملاءمة:</span>
                  <span className="text-[12px] font-black text-amber-700">{matchPercent}%</span>
                </div>
              </div>

              {/* Core metrics grid */}
              <div className="p-5 grid grid-cols-2 gap-4 bg-white">
                <div>
                  <span className="text-[11px] text-text-secondary block mb-0.5">القسط الشهري</span>
                  <span className="text-[16px] font-extrabold text-navy">{fmt(offer.monthlyInstallment)} ريال</span>
                </div>
                <div>
                  <span className="text-[11px] text-text-secondary block mb-0.5">معدل الربح (APR)</span>
                  <span className="text-[16px] font-extrabold text-navy">{offer.apr}%</span>
                </div>
                <div className="col-span-2 pt-2 border-t border-neutral-100">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-text-secondary">التكلفة الإضافية</span>
                    <span className="font-bold text-navy">{fmt(offer.totalCost)} ريال</span>
                  </div>
                </div>
              </div>

              {/* Card Footer Action */}
              <div className="px-5 py-3.5 bg-neutral-50/50 border-t border-neutral-100 flex items-center justify-between text-xs text-text-secondary group-hover:text-navy transition-colors">
                <div className="flex items-center gap-1">
                  <StatusBadge status={offer.safetyLevel} label={offer.safetyLabel} size="sm" />
                </div>
                <span className="font-bold text-orange group-hover:underline flex items-center gap-1">
                  عرض التفاصيل الكاملة
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="rotate-180">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 19 12 12 5" />
                  </svg>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit drawer */}
      {editOpen && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setEditOpen(false)} />
          <div className="absolute top-0 left-0 h-full w-full max-w-sm bg-white shadow-2xl overflow-y-auto animate-fade-in-up sm:rounded-r-2xl">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-navy">تعديل التمويل</h3>
                <button onClick={() => setEditOpen(false)} className="p-2 hover:bg-warm-bg rounded-xl transition-colors">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
              <div className="space-y-4">
                {[
                  { label: "المبلغ", value: "150,000", unit: "ريال" },
                  { label: "المدة", value: "5", unit: "سنوات" },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="block text-sm font-medium text-navy mb-1.5">{field.label}</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        defaultValue={field.value}
                        className="flex-1 bg-warm-bg border border-border rounded-xl px-4 py-3 text-navy focus:outline-none focus:border-navy/30 min-h-[44px]"
                      />
                      <span className="text-sm text-text-secondary">{field.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setEditOpen(false)}
                className="w-full mt-6 bg-orange hover:bg-orange-hover text-white font-semibold py-3 rounded-2xl transition-colors min-h-[48px]"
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
