"use client";

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { expectedScenario, worstScenario } from "@/data/scenarios";
import StatusBadge from "./StatusBadge";
import { PageBackdrop } from "@/components/ui/page-backdrop";
import type { Scenario } from "@/data/scenarios";

function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

function getYearLabel(year: number): string {
  switch (year) {
    case 1:
      return "السنة الأولى";
    case 2:
      return "السنة الثانية";
    case 3:
      return "السنة الثالثة";
    case 4:
      return "السنة الرابعة";
    case 5:
      return "السنة الخامسة";
    default:
      return `السنة ${year}`;
  }
}

/* ------------------------------------------------------------------ */
/* Data-color constants — palette validated for CVD safety & contrast  */
/* ------------------------------------------------------------------ */

// Each scenario keeps its own fixed hue everywhere (legend, lines, tooltips)
const SCEN_COLOR = {
  expected: "#0E7FB2", // blue — السيناريو المتوقع
  worst: "#C05B76", // rose — السيناريو السيئ
} as const;

const STATUS_COLOR = {
  safe: { line: "#0F6E9B", bg: "#E7F1F7" },
  caution: { line: "#8F4A2A", bg: "#F7ECE5" },
  danger: { line: "#7B3358", bg: "#F5E9EF" },
} as const;

// Salary-breakdown segments (adjacent-pair CVD ΔE ≥ 27 in this order)
const SALARY_SEGMENTS = [
  { key: "installment", label: "القسط الجديد", value: 2950, color: "#B05B37" },
  { key: "obligations", label: "الالتزامات الحالية", value: 1000, color: "#8B82D8" },
  { key: "expenses", label: "المصروفات الشهرية", value: 5000, color: "#C05B76" },
  { key: "remaining", label: "المتبقي لك", value: 3050, color: "#0E7FB2" },
] as const;

const SALARY_TOTAL = 12000;

// Debt balance: start + end of each year (identical across scenarios)
const DEBT_POINTS = [
  { label: "البداية", value: 150000 },
  { label: "1", value: 122000 },
  { label: "2", value: 93000 },
  { label: "3", value: 63000 },
  { label: "4", value: 32000 },
  { label: "5", value: 0 },
] as const;

/* ------------------------------------------------------------------ */
/* Stat tiles                                                          */
/* ------------------------------------------------------------------ */

function Sparkline({ points }: { points: number[] }) {
  const w = 76;
  const h = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / (points.length - 1);
  // RTL: first point at the right edge
  const coords = points.map((v, i) => ({
    x: w - i * step,
    y: 3 + (h - 6) * (1 - (v - min) / span),
  }));
  const last = coords[coords.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="overflow-visible">
      <polyline
        points={coords.map((c) => `${c.x},${c.y}`).join(" ")}
        fill="none"
        stroke="#A8B3B8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="3" fill={SCEN_COLOR.expected} stroke="#FFFFFF" strokeWidth="2" />
    </svg>
  );
}

function DeductionMeter({ rate, limit }: { rate: number; limit: number }) {
  const fillPct = Math.min(100, (rate / limit) * 100);
  return (
    <div>
      <div
        className="relative h-2 rounded-full bg-[#D9EAF3]"
        role="meter"
        aria-valuenow={rate}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-label={`نسبة الاستقطاع ${rate}% من حد ${limit}%`}
      >
        <div
          className="absolute top-0 right-0 h-2 rounded-full"
          style={{ width: `${fillPct}%`, backgroundColor: SCEN_COLOR.expected }}
        />
      </div>
      <p className="text-[10px] text-text-secondary mt-1.5">
        الحد الموصى به: <span className="font-semibold text-navy">{limit}%</span> من الراتب
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main trend chart — monthly remaining across the financing years     */
/* ------------------------------------------------------------------ */

const VB_W = 820;
const VB_H = 296;
const PLOT_TOP = 18;
const PLOT_BOTTOM = 246;
const X_FIRST = 730; // year 1 (right side — RTL)
const X_LAST = 38; // year 5 (left side)
const Y_MAX = 4000;
const SAFE_MIN = 3200; // remaining ≥ 3,200 → آمن
const DANGER_MAX = 2000; // remaining < 2,000 → خطورة

const X_POSITIONS = [0, 1, 2, 3, 4].map((i) => X_FIRST - (i * (X_FIRST - X_LAST)) / 4);

function yFor(v: number): number {
  return PLOT_BOTTOM - (v / Y_MAX) * (PLOT_BOTTOM - PLOT_TOP);
}

interface TrendChartProps {
  activeTab: "expected" | "worst";
  selectedYearIndex: number;
  onSelectYear: (idx: number) => void;
}

function TrendChart({ activeTab, selectedYearIndex, onSelectYear }: TrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const active = activeTab === "expected" ? expectedScenario : worstScenario;
  const other = activeTab === "expected" ? worstScenario : expectedScenario;
  const activeColor = SCEN_COLOR[activeTab];
  const otherColor = activeTab === "expected" ? SCEN_COLOR.worst : SCEN_COLOR.expected;

  const activePts = active.years.map((yr, i) => ({ x: X_POSITIONS[i], y: yFor(yr.remaining) }));
  const otherPts = other.years.map((yr, i) => ({ x: X_POSITIONS[i], y: yFor(yr.remaining) }));

  const nearestIndex = (clientX: number): number => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const vx = ((clientX - rect.left) / rect.width) * VB_W;
    let nearest = 0;
    let best = Infinity;
    X_POSITIONS.forEach((x, i) => {
      const d = Math.abs(x - vx);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    return nearest;
  };

  const zones = [
    { label: "أمان", y1: PLOT_TOP, y2: yFor(SAFE_MIN), status: "safe" as const },
    { label: "حذر", y1: yFor(SAFE_MIN), y2: yFor(DANGER_MAX), status: "caution" as const },
    { label: "خطورة", y1: yFor(DANGER_MAX), y2: PLOT_BOTTOM, status: "danger" as const },
  ].map((z) => ({ ...z, pillY: (z.y1 + z.y2) / 2 + 4 }));

  const ticks = [0, 1000, 2000, 3000, 4000];
  const endPoint = activePts[activePts.length - 1];
  const endValue = active.years[active.years.length - 1].remaining;

  // Tooltip anchoring (as % of the viewBox so it tracks the responsive SVG)
  const tooltip =
    hoverIdx !== null
      ? {
          x: (X_POSITIONS[hoverIdx] / VB_W) * 100,
          y: (Math.min(activePts[hoverIdx].y, otherPts[hoverIdx].y) / VB_H) * 100,
          shift:
            X_POSITIONS[hoverIdx] > VB_W * 0.78
              ? "-90%"
              : X_POSITIONS[hoverIdx] < VB_W * 0.2
              ? "-10%"
              : "-50%",
        }
      : null;

  return (
    <div className="overflow-x-auto" dir="rtl">
      <div className="relative min-w-[580px]">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="w-full h-auto"
          role="img"
          aria-label={`مخطط المتبقي الشهري خلال سنوات التمويل — ${active.label}`}
          onPointerMove={(e) => setHoverIdx(nearestIndex(e.clientX))}
          onPointerLeave={() => setHoverIdx(null)}
          onClick={(e) => onSelectYear(nearestIndex(e.clientX))}
        >
          {/* Status zone washes */}
          {zones.map((z) => (
            <rect
              key={z.label}
              x="8"
              y={z.y1}
              width={X_FIRST + 20 - 8}
              height={z.y2 - z.y1}
              fill={STATUS_COLOR[z.status].bg}
              opacity="0.65"
            />
          ))}

          {/* Gridlines — solid hairlines, one step off the surface */}
          {ticks.map((t) => (
            <line
              key={t}
              x1="8"
              y1={yFor(t)}
              x2={X_FIRST + 20}
              y2={yFor(t)}
              stroke={t === 0 ? "#DDE3E2" : "#ECEFEF"}
              strokeWidth="1"
            />
          ))}

          {/* Zone thresholds */}
          <line x1="8" y1={yFor(SAFE_MIN)} x2={X_FIRST + 20} y2={yFor(SAFE_MIN)} stroke={STATUS_COLOR.safe.line} strokeWidth="1" opacity="0.3" />
          <line x1="8" y1={yFor(DANGER_MAX)} x2={X_FIRST + 20} y2={yFor(DANGER_MAX)} stroke={STATUS_COLOR.danger.line} strokeWidth="1" opacity="0.3" />

          {/* Y-axis tick labels (right gutter — RTL reading side) */}
          {ticks.map((t) => (
            <text
              key={t}
              x={X_FIRST + 28}
              y={yFor(t) + 3.5}
              fontSize="10"
              fill="#64757C"
              textAnchor="start"
              style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}
            >
              {fmt(t)}
            </text>
          ))}

          {/* Zone pills (right side, vertically centered in each band) */}
          {zones.map((z) => (
            <g key={`pill-${z.label}`}>
              <rect x="686" y={z.pillY - 8.5} width="46" height="17" rx="8.5" fill={STATUS_COLOR[z.status].bg} stroke={STATUS_COLOR[z.status].line} strokeOpacity="0.25" />
              <text x="709" y={z.pillY + 3.5} fontSize="9.5" fontWeight="600" fill={STATUS_COLOR[z.status].line} textAnchor="middle">
                {z.label}
              </text>
            </g>
          ))}

          {/* Crosshair */}
          {hoverIdx !== null && (
            <line
              x1={X_POSITIONS[hoverIdx]}
              y1={PLOT_TOP}
              x2={X_POSITIONS[hoverIdx]}
              y2={PLOT_BOTTOM}
              stroke="#082F3E"
              strokeWidth="1"
              opacity="0.35"
            />
          )}

          {/* De-emphasized comparison line (keeps its own fixed hue) */}
          <polyline
            points={otherPts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={otherColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.35"
          />

          {/* Active scenario line */}
          <polyline
            points={activePts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={activeColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Direct label at the line end (selective labeling) */}
          <text
            x={endPoint.x}
            y={endPoint.y - 14}
            fontSize="11"
            fontWeight="700"
            fill="#132D38"
            textAnchor="middle"
            stroke="#FFFFFF"
            strokeWidth="4"
            style={{ paintOrder: "stroke" }}
          >
            {fmt(endValue)}
          </text>

          {/* Markers — series hue, 2px surface ring, keyboard-focusable */}
          {active.years.map((yr, i) => {
            const isSelected = selectedYearIndex === i;
            const p = activePts[i];
            return (
              <g key={yr.year}>
                {isSelected && <circle cx={p.x} cy={p.y} r="12" fill="none" stroke={activeColor} strokeWidth="1.5" opacity="0.4" />}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 7 : 5}
                  fill={activeColor}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  tabIndex={0}
                  role="button"
                  aria-label={`السنة ${yr.year}: المتبقي ${fmt(yr.remaining)} ريال — ${yr.statusLabel}`}
                  className="cursor-pointer outline-offset-4 transition-all duration-200"
                  onFocus={() => setHoverIdx(i)}
                  onBlur={() => setHoverIdx(null)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectYear(i);
                    }
                  }}
                />
              </g>
            );
          })}

          {/* X-axis year labels */}
          {active.years.map((yr, i) => (
            <text
              key={yr.year}
              x={X_POSITIONS[i]}
              y={PLOT_BOTTOM + 22}
              fontSize="10.5"
              fontWeight={selectedYearIndex === i ? "700" : "400"}
              fill={selectedYearIndex === i ? "#082F3E" : "#64757C"}
              textAnchor="middle"
              className="transition-all duration-200"
            >
              السنة {yr.year}
            </text>
          ))}
        </svg>

        {/* Tooltip — lists both series at the hovered year */}
        {tooltip && hoverIdx !== null && (
          <div
            className="absolute z-10 pointer-events-none bg-white rounded-[15px] border border-border shadow-lg px-3.5 py-2.5 min-w-[170px]"
            style={{
              left: `${tooltip.x}%`,
              top: `${tooltip.y}%`,
              transform: `translate(${tooltip.shift}, calc(-100% - 14px))`,
            }}
          >
            <p className="text-[11px] font-bold text-navy mb-1.5">
              {getYearLabel(hoverIdx + 1)}
              <span className="font-normal text-text-secondary"> — المتبقي شهرياً</span>
            </p>
            {[
              { label: expectedScenario.label, value: expectedScenario.years[hoverIdx].remaining, color: SCEN_COLOR.expected },
              { label: worstScenario.label, value: worstScenario.years[hoverIdx].remaining, color: SCEN_COLOR.worst },
            ].map((row) => (
              <div key={row.label} className="flex items-center gap-2 py-0.5">
                <span className="w-3.5 h-[3px] rounded-full flex-shrink-0" style={{ backgroundColor: row.color }} />
                <span className="text-xs font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {fmt(row.value)}
                </span>
                <span className="text-[10px] text-text-secondary">{row.label.replace("السيناريو ", "")}</span>
              </div>
            ))}
            <p className="text-[10px] text-text-secondary mt-1 pt-1 border-t border-border/60">
              الدين المتبقي: {expectedScenario.years[hoverIdx].debtLeft === 0 ? "مسدد" : `${fmt(expectedScenario.years[hoverIdx].debtLeft)} ر.س`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Salary breakdown — single horizontal stacked bar                    */
/* ------------------------------------------------------------------ */

function SalaryBreakdownCard() {
  return (
    <div className="bg-white rounded-[15px] border border-border p-6">
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="font-bold text-navy text-sm">توزيع راتبك الشهري</h3>
        <span className="text-xs text-text-secondary">
          الإجمالي <strong className="text-navy">{fmt(SALARY_TOTAL)}</strong> ر.س
        </span>
      </div>
      <p className="text-xs text-text-secondary mb-5">السنة الأولى — وفق السيناريو المتوقع</p>

      {/* Stacked bar: 2px surface gaps separate the segments */}
      <div className="flex h-[22px] gap-[2px]" role="img" aria-label="توزيع الراتب الشهري بين القسط والالتزامات والمصروفات والمتبقي">
        {SALARY_SEGMENTS.map((seg, i) => (
          <div
            key={seg.key}
            tabIndex={0}
            className={`relative group h-full transition-[filter] duration-150 hover:brightness-110 focus:brightness-110 outline-offset-2 ${
              i === 0 ? "rounded-s-lg" : i === SALARY_SEGMENTS.length - 1 ? "rounded-e-lg" : ""
            }`}
            style={{ width: `${(seg.value / SALARY_TOTAL) * 100}%`, backgroundColor: seg.color }}
            aria-label={`${seg.label}: ${fmt(seg.value)} ريال (${Math.round((seg.value / SALARY_TOTAL) * 100)}%)`}
          >
            <div className="hidden group-hover:block group-focus:block absolute bottom-full right-1/2 translate-x-1/2 mb-2 z-10 bg-white rounded-lg border border-border shadow-lg px-3 py-1.5 whitespace-nowrap pointer-events-none">
              <span className="text-xs font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                {fmt(seg.value)} ر.س
              </span>
              <span className="text-[10px] text-text-secondary"> · {seg.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Legend rows double as the always-visible value readout */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 mt-5">
        {SALARY_SEGMENTS.map((seg) => (
          <div key={seg.key} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0" style={{ backgroundColor: seg.color }} />
            <span className="text-xs text-text-secondary flex-1">{seg.label}</span>
            <span className="text-xs font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
              {fmt(seg.value)}
            </span>
            <span className="text-[10px] text-text-secondary w-8" style={{ fontVariantNumeric: "tabular-nums" }}>
              {Math.round((seg.value / SALARY_TOTAL) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Debt burn-down — column chart                                       */
/* ------------------------------------------------------------------ */

function DebtBurndownCard() {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 440;
  const H = 212;
  const TOP = 24;
  const BOTTOM = 172;
  const RIGHT = 376; // first column (RTL)
  const LEFT = 28;
  const BAR_W = 22;
  const MAX = 150000;
  const step = (RIGHT - LEFT) / (DEBT_POINTS.length - 1);
  const xs = DEBT_POINTS.map((_, i) => RIGHT - i * step);
  const yV = (v: number) => BOTTOM - (v / MAX) * (BOTTOM - TOP);

  // ≤24px column, 4px rounded data-end, square at the baseline
  const barPath = (cx: number, v: number) => {
    const x = cx - BAR_W / 2;
    const top = Math.min(yV(v), BOTTOM - 3);
    const r = 4;
    return `M ${x},${BOTTOM} L ${x},${top + r} Q ${x},${top} ${x + r},${top} L ${x + BAR_W - r},${top} Q ${x + BAR_W},${top} ${x + BAR_W},${top + r} L ${x + BAR_W},${BOTTOM} Z`;
  };

  return (
    <div className="bg-white rounded-[15px] border border-border p-6">
      <h3 className="font-bold text-navy text-sm mb-1">مسار سداد الدين</h3>
      <p className="text-xs text-text-secondary mb-4">رصيد التمويل المتبقي بنهاية كل سنة (بآلاف الريالات)</p>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="رصيد الدين المتبقي بنهاية كل سنة من 150,000 ريال حتى السداد الكامل" onPointerLeave={() => setHoverIdx(null)}>
          {/* Gridlines + tick labels */}
          {[0, 50000, 100000, 150000].map((t) => (
            <g key={t}>
              <line x1="12" y1={yV(t)} x2={RIGHT + 18} y2={yV(t)} stroke={t === 0 ? "#DDE3E2" : "#ECEFEF"} strokeWidth="1" />
              <text x={RIGHT + 24} y={yV(t) + 3.5} fontSize="9.5" fill="#64757C" textAnchor="start" style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}>
                {t / 1000}
              </text>
            </g>
          ))}

          {DEBT_POINTS.map((d, i) => (
            <g key={d.label}>
              {/* Hit band wider than the mark */}
              <rect
                x={xs[i] - step / 2}
                y={TOP - 10}
                width={step}
                height={BOTTOM - TOP + 10}
                fill="transparent"
                onPointerEnter={() => setHoverIdx(i)}
              />
              {d.value > 0 ? (
                <path
                  d={barPath(xs[i], d.value)}
                  fill="#8B82D8"
                  opacity={hoverIdx === null || hoverIdx === i ? 1 : 0.55}
                  className="transition-opacity duration-150 pointer-events-none"
                />
              ) : (
                <rect x={xs[i] - BAR_W / 2} y={BOTTOM - 3} width={BAR_W} height="3" rx="1.5" fill="#EFEDF9" className="pointer-events-none" />
              )}
              <text x={xs[i]} y={BOTTOM + 16} fontSize="9.5" fill={hoverIdx === i ? "#082F3E" : "#64757C"} textAnchor="middle">
                {d.label === "البداية" ? d.label : `السنة ${d.label}`}
              </text>
            </g>
          ))}

          {/* Selective direct labels: first and last only */}
          <text x={xs[0] + BAR_W / 2} y={yV(DEBT_POINTS[0].value) - 7} fontSize="10" fontWeight="700" fill="#132D38" textAnchor="end" style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}>
            {fmt(DEBT_POINTS[0].value)}
          </text>
          <text x={xs[xs.length - 1] - BAR_W / 2 + 36} y={BOTTOM - 10} fontSize="10" fontWeight="700" fill={STATUS_COLOR.safe.line} textAnchor="middle">
            ✓ مسدد بالكامل
          </text>
        </svg>

        {hoverIdx !== null && (
          <div
            className="absolute z-10 pointer-events-none bg-white rounded-lg border border-border shadow-lg px-3 py-1.5 whitespace-nowrap"
            style={{
              left: `${(xs[hoverIdx] / W) * 100}%`,
              top: `${(yV(DEBT_POINTS[hoverIdx].value) / H) * 100}%`,
              transform: `translate(${xs[hoverIdx] > W * 0.75 ? "-85%" : xs[hoverIdx] < W * 0.2 ? "-15%" : "-50%"}, calc(-100% - 10px))`,
            }}
          >
            <span className="text-xs font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
              {DEBT_POINTS[hoverIdx].value === 0 ? "مسدد" : `${fmt(DEBT_POINTS[hoverIdx].value)} ر.س`}
            </span>
            <span className="text-[10px] text-text-secondary">
              {" "}· {DEBT_POINTS[hoverIdx].label === "البداية" ? "بداية التمويل" : `نهاية السنة ${DEBT_POINTS[hoverIdx].label}`}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Salary projection — annotated milestone timeline                    */
/* ------------------------------------------------------------------ */

// Mid-year salary checkpoints (expected scenario: gradual ~3%/yr raise)
const SALARY_PROJ = [
  { year: 1, calYear: 2026, salary: 12000 },
  { year: 2, calYear: 2027, salary: 12360 },
  { year: 3, calYear: 2028, salary: 12730 },
  { year: 4, calYear: 2029, salary: 13110 },
  { year: 5, calYear: 2030, salary: 13500 },
] as const;

const SP_W = 880;
const SP_H = 410;
const SP_TOP = 190; // headroom above the line is reserved for the callout cards
const SP_BOTTOM = 345;
const SP_X_FIRST = 795; // year 1 (right side — RTL)
const SP_X_LAST = 95;
const SP_Y_MIN = 11800;
const SP_Y_MAX = 13700;
const SP_CARD_LIFT = 44; // distance between a point and its card's bottom edge

function SalaryProjectionCard() {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const xs = SALARY_PROJ.map(
    (_, i) => SP_X_FIRST - (i * (SP_X_FIRST - SP_X_LAST)) / (SALARY_PROJ.length - 1)
  );
  const ySal = (v: number) =>
    SP_BOTTOM - ((v - SP_Y_MIN) / (SP_Y_MAX - SP_Y_MIN)) * (SP_BOTTOM - SP_TOP);
  const pts = SALARY_PROJ.map((d, i) => ({ x: xs[i], y: ySal(d.salary) }));

  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x},${p.y}`).join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x},${SP_BOTTOM} L ${pts[0].x},${SP_BOTTOM} Z`;
  const ticks = [12000, 12500, 13000, 13500];

  return (
    <div className="bg-white rounded-[15px] border border-border p-6">
      <h3 className="font-bold text-navy text-sm mb-1">مخطط الراتب المتوقع وخيارات التمويل</h3>
      <p className="text-xs text-text-secondary mb-4">
        مسار راتبك الشهري المتوقع (بالريال) مع موقف التمويل عند منتصف كل سنة — وفق السيناريو المتوقع.
      </p>

      <div className="overflow-x-auto" dir="rtl">
        <div className="relative min-w-[880px]">
          <svg
            viewBox={`0 0 ${SP_W} ${SP_H}`}
            className="w-full h-auto"
            role="img"
            aria-label="مخطط الراتب الشهري المتوقع يرتفع من 12,000 إلى 13,500 ريال خلال سنوات التمويل الخمس، مع تفاصيل القسط والمتبقي والدين عند كل سنة"
          >
            <defs>
              <linearGradient id="salaryAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SCEN_COLOR.expected} stopOpacity="0.16" />
                <stop offset="100%" stopColor={SCEN_COLOR.expected} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Gridlines + y tick labels (left gutter — the year-1 cards occupy the right) */}
            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={50}
                  y1={ySal(t)}
                  x2={SP_X_FIRST + 20}
                  y2={ySal(t)}
                  stroke="#ECEFEF"
                  strokeWidth="1"
                />
                <text
                  x={44}
                  y={ySal(t) + 3.5}
                  fontSize="10"
                  fill="#64757C"
                  textAnchor="end"
                  style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}
                >
                  {fmt(t)}
                </text>
              </g>
            ))}
            {/* Baseline */}
            <line
              x1={50}
              y1={SP_BOTTOM}
              x2={SP_X_FIRST + 20}
              y2={SP_BOTTOM}
              stroke="#DDE3E2"
              strokeWidth="1"
            />

            {/* Area wash + salary line */}
            <path d={areaPath} fill="url(#salaryAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke={SCEN_COLOR.expected}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Connectors from each card down to its point */}
            {pts.map((p, i) => (
              <g key={`conn-${i}`} opacity={hoverIdx === null || hoverIdx === i ? 0.55 : 0.25} className="transition-opacity duration-150">
                <line x1={p.x} y1={p.y - SP_CARD_LIFT + 2} x2={p.x} y2={p.y - 15} stroke="#A8B3B8" strokeWidth="1.5" />
                <polygon points={`${p.x - 3.5},${p.y - 16} ${p.x + 3.5},${p.y - 16} ${p.x},${p.y - 9}`} fill="#A8B3B8" />
              </g>
            ))}

            {/* Markers — series hue, 2px surface ring, generous hit area */}
            {pts.map((p, i) => (
              <g key={`pt-${i}`}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="16"
                  fill="transparent"
                  className="cursor-pointer"
                  onPointerEnter={() => setHoverIdx(i)}
                  onPointerLeave={() => setHoverIdx(null)}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoverIdx === i ? 7 : 5}
                  fill={SCEN_COLOR.expected}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  className="pointer-events-none transition-all duration-150"
                />
              </g>
            ))}

            {/* X-axis calendar-year labels */}
            {SALARY_PROJ.map((d, i) => (
              <text
                key={d.calYear}
                x={xs[i]}
                y={SP_BOTTOM + 22}
                fontSize="10.5"
                fontWeight={hoverIdx === i ? "700" : "400"}
                fill={hoverIdx === i ? "#082F3E" : "#64757C"}
                textAnchor="middle"
                style={{ fontVariantNumeric: "tabular-nums", direction: "ltr" }}
              >
                {d.calYear}
              </text>
            ))}
          </svg>

          {/* Milestone callout cards — always visible, real HTML for accessibility */}
          {SALARY_PROJ.map((d, i) => {
            const yr = expectedScenario.years[i];
            const anchorY = pts[i].y - SP_CARD_LIFT;
            return (
              <div
                key={d.year}
                className={`absolute w-[152px] bg-white rounded-[15px] border overflow-hidden transition-shadow duration-150 ${
                  hoverIdx === i ? "border-border shadow-md" : "border-border/80 shadow-sm"
                }`}
                style={{
                  left: `${(xs[i] / SP_W) * 100}%`,
                  bottom: `${(1 - anchorY / SP_H) * 100}%`,
                  transform: "translateX(-50%)",
                }}
                onPointerEnter={() => setHoverIdx(i)}
                onPointerLeave={() => setHoverIdx(null)}
              >
                <div className="h-[3px]" style={{ backgroundColor: STATUS_COLOR[yr.status].line, opacity: 0.7 }} />
                <div className="px-2.5 py-2">
                  <p className="text-[10.5px] font-bold text-navy leading-tight">
                    {getYearLabel(d.year)}{" "}
                    <span className="font-normal text-text-secondary">(منتصف {d.calYear})</span>
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={yr.status} label={yr.statusLabel} size="sm" />
                  </div>
                  <div className="space-y-0.5 mt-1.5">
                    {[
                      { label: "الراتب المتوقع", value: fmt(d.salary), strong: true },
                      { label: "القسط", value: fmt(yr.installment), strong: false },
                      { label: "المتبقي شهرياً", value: fmt(yr.remaining), strong: false },
                      { label: "الدين المتبقي", value: yr.debtLeft === 0 ? "مسدد" : fmt(yr.debtLeft), strong: false },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-1 text-[10px]">
                        <span className="text-text-secondary">{row.label}</span>
                        <span
                          className={row.strong ? "font-bold text-navy" : "font-semibold text-navy"}
                          style={{ fontVariantNumeric: "tabular-nums" }}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Data table — the chart's always-reachable twin                      */
/* ------------------------------------------------------------------ */

function ScenarioTable({ scenario }: { scenario: Scenario }) {
  return (
    <div className="overflow-x-auto rounded-[15px] border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-warm-bg text-xs text-text-secondary">
            <th className="px-4 py-2.5 font-medium text-right">السنة</th>
            <th className="px-4 py-2.5 font-medium text-right">القسط الشهري</th>
            <th className="px-4 py-2.5 font-medium text-right">المتبقي شهرياً</th>
            <th className="px-4 py-2.5 font-medium text-right">الدين المتبقي</th>
            <th className="px-4 py-2.5 font-medium text-right">التقييم</th>
          </tr>
        </thead>
        <tbody style={{ fontVariantNumeric: "tabular-nums" }}>
          {scenario.years.map((yr) => (
            <tr key={yr.year} className="border-t border-border/60">
              <td className="px-4 py-2.5 text-navy font-medium">{getYearLabel(yr.year)}</td>
              <td className="px-4 py-2.5 text-navy">{fmt(yr.installment)}</td>
              <td className="px-4 py-2.5 font-semibold text-navy">{fmt(yr.remaining)}</td>
              <td className="px-4 py-2.5 text-navy">{yr.debtLeft === 0 ? "مسدد" : fmt(yr.debtLeft)}</td>
              <td className="px-4 py-2.5">
                <StatusBadge status={yr.status} label={yr.statusLabel} size="sm" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AnalysisPage() {
  const { setStep } = useAppStore();
  const [activeTab, setActiveTab] = useState<"expected" | "worst">("expected");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedYearIndex, setSelectedYearIndex] = useState(0);

  const scenario = activeTab === "expected" ? expectedScenario : worstScenario;
  const activeYearData = scenario.years[selectedYearIndex] || scenario.years[0];

  // Reset selected year when switching scenario tabs to prevent out of bounds
  const handleTabChange = (tab: "expected" | "worst") => {
    setActiveTab(tab);
    setSelectedYearIndex(0);
  };

  const safeYears = expectedScenario.years.filter((y) => y.status === "safe").length;

  // Close the edit drawer with Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div className="flex-1 w-full relative bg-[#faf8f5]">
      <PageBackdrop />
      <div className="relative z-10 max-w-[1000px] mx-auto w-full px-4 py-6 space-y-6">
      {/* Page Header */}
      <header className="animate-fade-in-up">
        <div className="flex items-center gap-3 mb-3">
          <span className="inline-flex items-center gap-1.5 bg-purple-light text-purple text-xs font-bold px-3 py-1.5 rounded-full">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
            </svg>
            الخطوة 2 من 3 — التحليل
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="w-8 h-1 rounded-full bg-purple" />
            <span className="w-8 h-1 rounded-full bg-purple" />
            <span className="w-8 h-1 rounded-full bg-purple/20" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-[32px] leading-snug font-bold text-navy mb-2">
          هل يناسبك هذا التمويل؟
        </h1>
        <p className="text-text-secondary leading-relaxed max-w-2xl">
          حللنا أثر التمويل على وضعك الحالي والمسار المتوقع خلال مدة السداد.
        </p>
      </header>

      {/* Decision Card — the page verdict, elevated above everything else */}
      <section className="relative overflow-hidden bg-white rounded-[15px] border border-border shadow-[0_1px_3px_rgba(8,47,62,0.06),0_8px_24px_-12px_rgba(8,47,62,0.12)] animate-fade-in-up anim-delay-1">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-caution via-caution/60 to-caution/20" aria-hidden="true" />
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4 mb-5">
            <div className="w-12 h-12 rounded-[15px] bg-caution-bg text-caution flex-shrink-0 flex items-center justify-center">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div className="min-w-0">
              <StatusBadge status="caution" label="مناسب مع الحذر" size="sm" />
              <h2 className="text-lg sm:text-xl font-bold text-navy mt-2 leading-snug">
                يمكنك تحمل التمويل، لكن هامش الأمان المالي قد ينخفض مستقبلًا
              </h2>
            </div>
          </div>
          <p className="text-text-secondary leading-relaxed mb-6 max-w-3xl">
            وفق بياناتك الحالية، تستطيع سداد القسط دون عجز مباشر. لكن ارتفاع المصروفات مع مرور الوقت قد يقلل المبلغ المتبقي لك، خصوصًا خلال السنوات الأخيرة من التمويل.
          </p>

          {/* KPI stat tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-warm-bg rounded-[15px] border border-border/60 p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg bg-white border border-border/60 text-text-secondary flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                </span>
                <p className="text-xs text-text-secondary">القسط الشهري</p>
              </div>
              <p className="text-2xl font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                2,950 <span className="text-xs font-normal text-text-secondary">ر.س</span>
              </p>
              <p className="text-[11px] text-text-secondary mt-auto pt-2">ثابت طوال 5 سنوات</p>
            </div>

            <div className="bg-warm-bg rounded-[15px] border border-border/60 p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg bg-white border border-border/60 text-text-secondary flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="5" x2="5" y2="19" />
                    <circle cx="6.5" cy="6.5" r="2.5" />
                    <circle cx="17.5" cy="17.5" r="2.5" />
                  </svg>
                </span>
                <p className="text-xs text-text-secondary">نسبة الاستقطاع</p>
              </div>
              <p className="text-2xl font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                24<span className="text-sm font-semibold">%</span> <span className="text-xs font-normal text-text-secondary">من الراتب</span>
              </p>
              <div className="mt-auto pt-2">
                <DeductionMeter rate={24} limit={33} />
              </div>
            </div>

            <div className="bg-warm-bg rounded-[15px] border border-border/60 p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg bg-white border border-border/60 text-text-secondary flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
                    <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
                    <path d="M18 12a2 2 0 0 0 0 4h4v-4z" />
                  </svg>
                </span>
                <p className="text-xs text-text-secondary">المتبقي شهرياً (سنة 1)</p>
              </div>
              <p className="text-2xl font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                3,050 <span className="text-xs font-normal text-text-secondary">ر.س</span>
              </p>
              <div className="mt-auto pt-2 flex items-end justify-between gap-2">
                <p className="text-[11px] text-safe font-medium flex items-start gap-0.5">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-px">
                    <polyline points="18 15 12 9 6 15" />
                  </svg>
                  يرتفع إلى 3,450 بنهاية المدة
                </p>
                <Sparkline points={expectedScenario.years.map((y) => y.remaining)} />
              </div>
            </div>

            <div className="bg-warm-bg rounded-[15px] border border-border/60 p-4 flex flex-col">
              <div className="flex items-center gap-2 mb-2">
                <span className="w-7 h-7 rounded-lg bg-white border border-border/60 text-text-secondary flex items-center justify-center flex-shrink-0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </span>
                <p className="text-xs text-text-secondary">سنوات ضمن منطقة الأمان</p>
              </div>
              <p className="text-2xl font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>
                {safeYears} <span className="text-xs font-normal text-text-secondary">من 5</span>
              </p>
              <div className="mt-auto pt-2">
                <div className="flex items-center gap-1.5 mb-1.5">
                  {expectedScenario.years.map((y) => (
                    <span
                      key={y.year}
                      title={`السنة ${y.year}: ${y.statusLabel}`}
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: STATUS_COLOR[y.status].line }}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-text-secondary">وفق السيناريو المتوقع</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editable Data Bar */}
      <div className="bg-white rounded-[15px] border border-border p-4 sm:px-5 flex flex-wrap items-center gap-2 animate-fade-in-up anim-delay-2">
        {[
          { label: "مبلغ التمويل", value: "150,000 ريال" },
          { label: "المدة", value: "5 سنوات" },
          { label: "الراتب", value: "12,000 ريال" },
          { label: "المصروفات", value: "5,000 ريال" },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5 bg-warm-bg border border-border/60 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-text-secondary">{item.label}</span>
            <strong className="text-navy font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
              {item.value}
            </strong>
          </span>
        ))}
        <button
          onClick={() => setDrawerOpen(true)}
          className="ms-auto inline-flex items-center gap-1.5 text-sm text-orange hover:text-orange-hover font-semibold px-2.5 py-1.5 rounded-lg hover:bg-orange/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
          </svg>
          تعديل البيانات
        </button>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 border border-dashed border-border rounded-[15px] px-4 py-3 text-xs text-text-secondary leading-relaxed">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p>
          هذه النتائج تقديرية وتوعوية، وتعتمد على البيانات التي أدخلتها وافتراضات اقتصادية قابلة للتغير. ولا تمثل موافقة ائتمانية أو توصية مالية ملزمة.
        </p>
      </div>

      {/* Scenario Tabs */}
      <div className="bg-white rounded-[15px] border border-border overflow-hidden animate-fade-in-up anim-delay-3">
        <div className="flex border-b border-border bg-warm-bg/60" role="tablist" aria-label="سيناريوهات التحليل">
          {(
            [
              { id: "expected", scen: expectedScenario },
              { id: "worst", scen: worstScenario },
            ] as const
          ).map(({ id, scen }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => handleTabChange(id)}
              className={`flex-1 px-4 sm:px-6 py-4 text-sm font-semibold transition-colors relative cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-purple ${
                activeTab === id
                  ? "text-navy bg-white"
                  : "text-text-secondary hover:text-navy hover:bg-white/60"
              }`}
            >
              {activeTab === id && (
                <span className="absolute top-0 right-0 left-0 h-[3px]" style={{ backgroundColor: SCEN_COLOR[id] }} />
              )}
              <span className="flex items-center justify-center gap-2">
                <span
                  className="w-3.5 h-[3px] rounded-full transition-opacity"
                  style={{ backgroundColor: SCEN_COLOR[id], opacity: activeTab === id ? 1 : 0.45 }}
                />
                {scen.label}
              </span>
              <span className="hidden sm:block text-xs font-normal mt-0.5 text-text-secondary">
                {scen.description}
              </span>
            </button>
          ))}
        </div>

        <div className="p-6 space-y-6">
          {/* Bot message */}
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-[15px] bg-purple-light ring-1 ring-purple/20 flex-shrink-0 flex items-center justify-center mt-0.5">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8B82D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <p className="text-navy leading-relaxed text-sm bg-warm-bg border border-border/60 rounded-[15px] rounded-tr-md px-4 py-3">
              {scenario.message}
            </p>
          </div>

          {/* Assumptions */}
          <details className="group">
            <summary className="text-sm font-medium text-purple cursor-pointer hover:underline list-none flex items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-open:rotate-90">
                <polyline points="9 18 15 12 9 6" />
              </svg>
              افتراضات هذا السيناريو
            </summary>
            <ul className="mt-2 space-y-1 pr-5">
              {scenario.assumptions.map((a, i) => (
                <li key={i} className="text-sm text-text-secondary flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple/40 flex-shrink-0" />
                  {a}
                </li>
              ))}
            </ul>
          </details>

          {/* Trend chart: monthly remaining across the financing years */}
          <div className="space-y-4 pt-4 border-t border-border/60">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-navy">مسار المتبقي الشهري خلال سنوات التمويل</h3>
                <p className="text-xs text-text-secondary mt-0.5">
                  المبلغ المتبقي لك كل شهر بعد القسط والالتزامات والمصروفات — اضغط على أي سنة لعرض تفاصيلها.
                </p>
              </div>
              {/* Legend — both series, fixed hues */}
              <div className="flex items-center gap-4 text-[11px] text-text-secondary flex-shrink-0">
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-[3px] rounded-full" style={{ backgroundColor: SCEN_COLOR.expected, opacity: activeTab === "expected" ? 1 : 0.4 }} />
                  المتوقع
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-4 h-[3px] rounded-full" style={{ backgroundColor: SCEN_COLOR.worst, opacity: activeTab === "worst" ? 1 : 0.4 }} />
                  السيئ
                </span>
              </div>
            </div>

            <div className="bg-white rounded-[15px] border border-border p-4 sm:p-5">
              {/* Selected-year detail */}
              <div className="mb-5 grid grid-cols-1 md:grid-cols-2 gap-4 items-center bg-warm-bg p-5 rounded-[15px] border border-border/60">
                <div className="flex items-center justify-between border-b md:border-b-0 md:border-l border-border/80 pb-3 md:pb-0 md:pl-5">
                  <div>
                    <span className="text-xs text-text-secondary block mb-1">السنة المختارة:</span>
                    <h4 className="font-bold text-navy text-lg">{getYearLabel(activeYearData.year)}</h4>
                  </div>
                  <StatusBadge status={activeYearData.status} label={activeYearData.statusLabel} size="md" />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <span className="text-[10px] text-text-secondary block">القسط</span>
                    <span className="text-sm font-extrabold text-navy mt-0.5 block" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {fmt(activeYearData.installment)} ر.س
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-text-secondary block">المتبقي شهرياً</span>
                    <span
                      className={`text-sm font-extrabold mt-0.5 block ${
                        activeYearData.status === "danger" ? "text-danger" : activeYearData.status === "caution" ? "text-caution" : "text-safe"
                      }`}
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {fmt(activeYearData.remaining)} ر.س
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-text-secondary block">الدين المتبقي</span>
                    <span className="text-sm font-extrabold text-navy mt-0.5 block" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {activeYearData.debtLeft === 0 ? "مسدد" : `${fmt(activeYearData.debtLeft)} ر.س`}
                    </span>
                  </div>
                </div>
              </div>

              <TrendChart
                activeTab={activeTab}
                selectedYearIndex={selectedYearIndex}
                onSelectYear={setSelectedYearIndex}
              />

              {/* Year explanation */}
              <p className="text-xs text-text-secondary leading-relaxed bg-warm-bg rounded-[15px] p-4 border border-border/60 mt-4">
                💡 {activeYearData.explanation}
              </p>

              {/* Table view — every charted value, reachable without hovering */}
              <details className="group mt-4">
                <summary className="text-sm font-medium text-purple cursor-pointer hover:underline list-none flex items-center gap-1">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-open:rotate-90">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                  عرض جدول البيانات
                </summary>
                <div className="mt-3">
                  <ScenarioTable scenario={scenario} />
                </div>
              </details>
            </div>
          </div>

          {/* Scenario Result Summary */}
          <div
            className={`flex items-start gap-3 rounded-[15px] p-5 border ${
              activeTab === "expected"
                ? "bg-safe-bg/50 border-safe/20"
                : "bg-danger-bg/50 border-danger/20"
            }`}
          >
            <div
              className={`w-9 h-9 rounded-[15px] flex-shrink-0 flex items-center justify-center ${
                activeTab === "expected" ? "bg-safe/10 text-safe" : "bg-danger/10 text-danger"
              }`}
            >
              {activeTab === "expected" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <h3 className="font-bold text-navy">{scenario.resultTitle}</h3>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    activeTab === "expected"
                      ? "bg-safe/10 text-safe"
                      : "bg-danger/10 text-danger"
                  }`}
                >
                  {scenario.resultStatus}
                </span>
              </div>
              <p className="text-sm text-text-secondary leading-relaxed">
                {scenario.resultText}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Salary projection with financing milestones */}
      <SalaryProjectionCard />

      {/* Deeper analytics: salary breakdown + debt burn-down */}
      <section>
        <h2 className="text-sm font-bold text-navy mb-1">نظرة أعمق على أرقامك</h2>
        <p className="text-xs text-text-secondary mb-4">كيف يتوزع راتبك، وكيف ينخفض الدين سنة بعد سنة.</p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SalaryBreakdownCard />
          <DebtBurndownCard />
        </div>
      </section>

      {/* Alternative Suggestion */}
      <section className="relative overflow-hidden bg-white rounded-[15px] border border-purple/25">
        <div className="absolute inset-0 bg-gradient-to-bl from-purple-light/60 via-transparent to-transparent pointer-events-none" aria-hidden="true" />
        <div className="relative p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-[15px] bg-purple-light flex items-center justify-center flex-shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8B82D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18h6" />
                <path d="M10 22h4" />
                <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-navy">خيار أكثر أمانًا</h3>
              <p className="text-[11px] text-purple font-semibold">اقتراح مبني على تحليل وضعك</p>
            </div>
          </div>
          <p className="text-sm text-text-secondary leading-relaxed mb-5 max-w-2xl">
            يمكنك تحسين هامش الأمان المالي من خلال خفض مبلغ التمويل إلى 120,000 ريال أو زيادة مدة السداد، مما يقلل الضغط الشهري المتوقع.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
            <div className="bg-white rounded-[15px] border border-border p-4">
              <p className="text-xs text-text-secondary mb-1.5">مبلغ مقترح</p>
              <div className="flex items-baseline gap-2 flex-wrap">
                <p className="text-lg font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>120,000 ريال</p>
                <p className="text-xs text-text-secondary line-through opacity-70" style={{ fontVariantNumeric: "tabular-nums" }}>150,000</p>
              </div>
            </div>
            <div className="bg-white rounded-[15px] border border-border p-4">
              <p className="text-xs text-text-secondary mb-1.5">مدة بديلة</p>
              <div className="flex items-baseline gap-2 flex-wrap">
                <p className="text-lg font-bold text-navy" style={{ fontVariantNumeric: "tabular-nums" }}>7 سنوات</p>
                <p className="text-xs text-text-secondary line-through opacity-70" style={{ fontVariantNumeric: "tabular-nums" }}>5 سنوات</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button className="bg-purple hover:bg-purple/90 active:scale-[0.98] text-white font-semibold px-6 py-3 rounded-[15px] text-sm transition-all duration-150 min-h-[44px] cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple">
              تطبيق الاقتراح
            </button>
            <button
              onClick={() => setDrawerOpen(true)}
              className="border border-border bg-white/70 text-navy font-medium px-6 py-3 rounded-[15px] text-sm transition-colors hover:bg-warm-bg min-h-[44px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy/40"
            >
              تعديل القيم بنفسي
            </button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <div className="text-center pb-6">
        <p className="text-sm text-text-secondary mb-3">
          جاهز للخطوة التالية؟ استعرض عروض التمويل المتوافقة مع وضعك.
        </p>
        <button
          onClick={() => setStep(3)}
          className="group inline-flex items-center justify-center gap-2.5 bg-orange hover:bg-orange-hover text-white font-bold px-8 py-4 rounded-[15px] text-lg transition-all duration-200 min-h-[52px] cursor-pointer shadow-lg shadow-orange/25 hover:shadow-orange/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          استعراض العروض المناسبة
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-200 group-hover:-translate-x-0.5">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
      </div>

      {/* Side Drawer - Edit Data */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تعديل البيانات"
            className="absolute top-0 left-0 h-full w-full max-w-md bg-white shadow-2xl overflow-y-auto animate-slide-in-start sm:rounded-r-2xl"
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-border px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-[15px] bg-orange/10 text-orange flex items-center justify-center">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-base font-bold text-navy">تعديل البيانات</h3>
                  <p className="text-[11px] text-text-secondary">يُعاد التحليل فور الحفظ</p>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق"
                className="p-2 hover:bg-warm-bg rounded-[15px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy/40"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                  { label: "الراتب الشهري", value: "12,000", unit: "ريال" },
                  { label: "الالتزامات الشهرية", value: "1,000", unit: "ريال" },
                  { label: "المصروفات الشهرية", value: "5,000", unit: "ريال" },
                ].map((field) => (
                  <div key={field.label}>
                    <label className="block text-sm font-medium text-navy mb-1.5">
                      {field.label}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        defaultValue={field.value}
                        className="w-full bg-warm-bg border border-border rounded-[15px] ps-4 pe-16 py-3 text-navy font-semibold transition-colors focus:outline-none focus:border-purple/50 focus:ring-2 focus:ring-purple/20 focus:bg-white min-h-[44px]"
                        style={{ fontVariantNumeric: "tabular-nums" }}
                      />
                      <span className="absolute end-4 top-1/2 -translate-y-1/2 text-sm text-text-secondary pointer-events-none">
                        {field.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setDrawerOpen(false)}
                className="w-full mt-6 bg-orange hover:bg-orange-hover active:scale-[0.99] text-white font-semibold py-3.5 rounded-[15px] transition-all duration-150 min-h-[48px] cursor-pointer shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                حفظ وتحديث التحليل
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
