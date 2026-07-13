"use client";

import { useEffect, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import type { FinancialIndicator } from "@shared/types";
import StatusBadge from "@/components/StatusBadge";
import { NUM, RISK_LABEL, RISK_STATUS, formatDate } from "./labels";

/** Status hues, reused from the app tokens so risk color is identical everywhere. */
const TIER_COLOR: Record<FinancialIndicator["tier"], string> = {
  safe: "var(--color-safe)",
  caution: "var(--color-caution)",
  high: "var(--color-danger)",
};

/** Card accent strip + ambient wash per tier — the card *feels* like its state. */
const TIER_BAR: Record<FinancialIndicator["tier"], string> = {
  safe: "bg-gradient-to-l from-safe via-safe/50 to-safe/15",
  caution: "bg-gradient-to-l from-caution via-caution/50 to-caution/15",
  high: "bg-gradient-to-l from-danger via-danger/50 to-danger/15",
};

const TIER_WASH: Record<FinancialIndicator["tier"], string> = {
  safe: "from-safe-bg/80",
  caution: "from-caution-bg/80",
  high: "from-danger-bg/80",
};

/** SAMA employee deduction cap — the red line the DBR meter is measured against. */
const DBR_CAP = 0.3333;

/* Semicircular gauge: 180° arc, RTL-neutral (it fills from the left end). */
const R = 78;
const CX = 100;
const CY = 96;
const ARC_LENGTH = Math.PI * R;

function arcPath(): string {
  return `M ${CX - R},${CY} A ${R},${R} 0 0 1 ${CX + R},${CY}`;
}

export default function HealthGauge({ indicator }: { indicator: FinancialIndicator }) {
  const score = Math.max(0, Math.min(100, indicator.score));
  const color = TIER_COLOR[indicator.tier];
  const dbrPct = Math.round(indicator.currentDbr * 1000) / 10;
  const capPct = Math.round(DBR_CAP * 1000) / 10;
  const shouldReduceMotion = useReducedMotion();

  // One animated value drives the arc, the number, and the DBR meter together,
  // so the whole reading "arrives" as a single gesture. Under reduced motion the
  // same animation runs with zero duration — the value lands instantly.
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const controls = animate(0, score, {
      duration: shouldReduceMotion ? 0 : 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setProgress(v),
    });
    return () => controls.stop();
  }, [score, shouldReduceMotion]);

  const fraction = score === 0 ? 1 : progress / score;

  return (
    <section className="relative overflow-hidden bg-white rounded-2xl border border-border shadow-[0_1px_3px_rgba(8,47,62,0.06),0_8px_24px_-12px_rgba(8,47,62,0.12)]">
      {/* Tier accent strip + soft ambient wash from the top edge */}
      <div className={`absolute inset-x-0 top-0 h-1 ${TIER_BAR[indicator.tier]}`} aria-hidden="true" />
      <div
        className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${TIER_WASH[indicator.tier]} to-transparent pointer-events-none`}
        aria-hidden="true"
      />

      <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-8">
        {/* Gauge */}
        <div className="shrink-0 mx-auto md:mx-0">
          <svg
            viewBox="0 0 200 116"
            className="w-[220px] h-auto"
            role="img"
            aria-label={`مؤشر صحتك المالية ${score} من 100 — ${RISK_LABEL[indicator.tier]}`}
          >
            {/* Track */}
            <path d={arcPath()} fill="none" stroke="var(--color-border)" strokeWidth="12" strokeLinecap="round" />
            {/* Score arc — swept in by the shared animated value */}
            <path
              d={arcPath()}
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${(progress / 100) * ARC_LENGTH} ${ARC_LENGTH}`}
            />
            {/* Score counts up alongside the arc */}
            <text
              x={CX}
              y={CY - 14}
              textAnchor="middle"
              fontSize="38"
              fontWeight="700"
              fill="var(--color-navy)"
              style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}
            >
              {Math.round(progress)}
            </text>
            <text x={CX} y={CY + 8} textAnchor="middle" fontSize="11" fill="var(--color-text-secondary)">
              من 100
            </text>
            {/* Scale ends */}
            <text x={CX - R} y={CY + 18} textAnchor="middle" fontSize="9.5" fill="var(--color-text-secondary)" style={{ direction: "ltr" }}>
              0
            </text>
            <text x={CX + R} y={CY + 18} textAnchor="middle" fontSize="9.5" fill="var(--color-text-secondary)" style={{ direction: "ltr" }}>
              100
            </text>
          </svg>
        </div>

        {/* Reading */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h2 className="text-lg font-bold text-navy">مؤشر صحتك المالية</h2>
            <StatusBadge status={RISK_STATUS[indicator.tier]} label={RISK_LABEL[indicator.tier]} size="sm" />
          </div>

          <p className="text-sm text-text-secondary leading-relaxed mb-5">{indicator.message}</p>

          {/* DBR against the SAMA cap */}
          <div className="bg-warm-bg rounded-xl border border-border/60 p-4">
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <span className="text-xs text-text-secondary">نسبة الالتزامات من دخلك (DBR)</span>
              <span className="text-base font-bold text-navy" style={NUM}>
                {dbrPct}%
              </span>
            </div>
            <div
              className="relative h-2 rounded-full bg-navy/10"
              role="meter"
              aria-valuenow={dbrPct}
              aria-valuemin={0}
              aria-valuemax={capPct}
              aria-label={`نسبة الالتزامات ${dbrPct}% من حد ${capPct}%`}
            >
              <div
                className="absolute top-0 right-0 h-2 rounded-full"
                style={{
                  width: `${Math.min(100, (dbrPct / capPct) * 100) * fraction}%`,
                  backgroundColor: color,
                }}
              />
            </div>
            <p className="text-[11px] text-text-secondary mt-2">
              الحد النظامي (ساما): <span className="font-semibold text-navy" style={NUM}>{capPct}%</span> من الدخل
            </p>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-text-secondary mt-3">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
              <path d="M21 2v6h-6" />
              <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
              <path d="M3 22v-6h6" />
              <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
            </svg>
            آخر تحديث {formatDate(indicator.updatedAt)} — يتغيّر المؤشر عند موافقة أي جهة على طلب تمويل.
          </p>
        </div>
      </div>
    </section>
  );
}
