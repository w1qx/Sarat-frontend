"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { OfferComplianceResult } from "@shared/types";
import { ShieldCheck, TriangleAlert, Info, FileQuestion } from "lucide-react";

/**
 * Compact SAMA-compliance indicator shown INLINE next to the offer's label on the analysis page.
 *
 * It replaces the full section: a small pill (an exclamation for a violating offer) that, on
 * hover / focus / tap, reveals the exact breached articles in a tooltip. The verdict is computed
 * by the backend's pure engine — this only renders it. Icon AND label, never colour alone; the
 * tooltip is keyboard- and touch-reachable (not hover-only), and portalled so it isn't clipped.
 */

const NUM: React.CSSProperties = { fontVariantNumeric: "tabular-nums" };

const VERDICT: Record<
  OfferComplianceResult["verdict"],
  { label: string; Icon: typeof ShieldCheck; pill: string; iconCls: string }
> = {
  compliant: {
    label: "مطابق",
    Icon: ShieldCheck,
    pill: "bg-safe-bg text-safe border-safe/25",
    iconCls: "text-safe",
  },
  non_compliant: {
    label: "غير مطابق",
    Icon: TriangleAlert,
    pill: "bg-danger-bg text-danger border-danger/30",
    iconCls: "text-danger",
  },
  review: {
    label: "للمراجعة",
    Icon: Info,
    pill: "bg-caution-bg text-caution border-caution/30",
    iconCls: "text-caution",
  },
  not_an_offer: {
    label: "غير مُتحقّق",
    Icon: FileQuestion,
    pill: "bg-navy/5 text-navy border-navy/15",
    iconCls: "text-navy",
  },
};

export default function SamaComplianceBadge({ result }: { result: OfferComplianceResult }) {
  const cfg = VERDICT[result.verdict];
  const fails = result.findings.filter((f) => f.status === "fail");
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const place = useCallback(() => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) });
  }, []);

  const show = useCallback(() => {
    place();
    setOpen(true);
  }, [place]);
  const hide = useCallback(() => setOpen(false), []);

  // A tooltip pinned to a moving viewport must close on scroll/resize rather than drift.
  useEffect(() => {
    if (!open) return;
    const onMove = () => hide();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, hide]);

  const summary =
    result.verdict === "non_compliant"
      ? `العرض غير مطابق للصيغة النموذجية — ${fails.length} مخالفات، اعرض التفاصيل`
      : result.verdict === "review"
        ? "العرض يحتاج مراجعة بسيطة، اعرض التفاصيل"
        : result.verdict === "compliant"
          ? "العرض مطابق للصيغة النموذجية (SAMA)"
          : "لم يُتحقّق من مطابقة الملف";

  return (
    <span className="relative inline-flex">
      <button
        ref={btnRef}
        type="button"
        aria-label={summary}
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        onClick={() => (open ? hide() : show())}
        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-help transition-colors ${cfg.pill}`}
      >
        <cfg.Icon className="w-3.5 h-3.5" aria-hidden="true" strokeWidth={2.4} />
        {cfg.label}
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            role="tooltip"
            dir="rtl"
            style={{ top: pos.top, right: pos.right }}
            className="fixed z-[60] w-[min(88vw,320px)] bg-white border border-border rounded-2xl shadow-[0_12px_40px_-12px_rgba(8,47,62,0.35)] p-3.5 text-right animate-fade-in"
          >
            <div className="flex items-center gap-1.5 mb-2">
              <span className={cfg.iconCls} aria-hidden="true">
                <cfg.Icon className="w-4 h-4" strokeWidth={2.4} />
              </span>
              <p className="text-xs font-bold text-navy">
                {result.verdict === "non_compliant"
                  ? "مخالفات الصيغة النموذجية (SAMA)"
                  : result.verdict === "review"
                    ? "ملاحظات على العرض"
                    : result.verdict === "compliant"
                      ? "مطابق للصيغة النموذجية (SAMA)"
                      : "لم يُتحقّق من الملف"}
              </p>
            </div>

            {fails.length > 0 ? (
              <ul role="list" className="space-y-1.5 max-h-64 overflow-y-auto">
                {fails.map((f) => (
                  <li key={f.code} className="flex items-start gap-1.5">
                    <span
                      className={`inline-flex items-center text-[9px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 mt-0.5 ${
                        f.severity === "high"
                          ? "bg-danger-bg text-danger border-danger/25"
                          : "bg-caution-bg text-caution border-caution/25"
                      }`}
                      style={NUM}
                    >
                      {f.article}
                    </span>
                    <span className="text-[11px] text-navy leading-relaxed" style={NUM}>
                      {f.message}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[11px] text-text-secondary leading-relaxed">
                {result.verdict === "compliant"
                  ? "لا توجد مخالفات — العرض يطابق الصيغة النموذجية لعقد التمويل الاستهلاكي من البنك المركزي."
                  : "الملف لا يبدو عرضاً تمويلياً، لذلك لم نُجرِ فحص المطابقة."}
              </p>
            )}

            {result.verdict === "non_compliant" && (
              <p className="text-[10px] text-text-secondary leading-relaxed mt-2 pt-2 border-t border-border/60">
                يُنصح بمراجعتها مع الجهة الممولة قبل التوقيع.
              </p>
            )}
          </div>,
          document.body,
        )}
    </span>
  );
}
