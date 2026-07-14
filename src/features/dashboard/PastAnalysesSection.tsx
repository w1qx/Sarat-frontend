"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import type { AnalysisSummary } from "@shared/types";
import StatusBadge from "@/components/StatusBadge";
import { GOAL_LABEL, NUM, RISK_LABEL, RISK_RAIL, RISK_STATUS, fmt, formatDate } from "./labels";

/** TODO(backend): deep-link to the stored analysis (/analysis/[id]) once results are persisted. */
const analysisHref = (id: string) => `/advisor?analysis=${id}`;

export default function PastAnalysesSection({ analyses }: { analyses: AnalysisSummary[] }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section>
      <h2 className="text-base font-bold text-navy mb-1">تحليلاتك السابقة</h2>
      <p className="text-xs text-text-secondary mb-4">
        كل تحليل محفوظ بافتراضاته، ويمكنك الرجوع إليه ومقارنته لاحقاً.
      </p>

      {analyses.length === 0 ? (
        <div className="bg-white rounded-[15px] border border-dashed border-border p-8 text-center">
          <p className="text-sm font-semibold text-navy mb-1">لم تجرِ أي تحليل بعد</p>
          <p className="text-xs text-text-secondary leading-relaxed mb-4">
            ابدأ تحليلك الأول لتعرف أثر التمويل على وضعك قبل أن تلتزم به.
          </p>
          <Link
            href="/advisor"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 bg-orange hover:bg-orange-hover text-white text-sm font-semibold rounded-[15px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            ابدأ تحليلاً جديداً
          </Link>
        </div>
      ) : (
        <motion.ul
          className="bg-white rounded-[15px] border border-border overflow-hidden divide-y divide-border/60"
          variants={{ visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }}
          initial="hidden"
          animate="visible"
        >
          {analyses.map((analysis) => (
            <motion.li
              key={analysis.id}
              variants={{
                hidden: { opacity: 0, x: shouldReduceMotion ? 0 : 12 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: shouldReduceMotion
                    ? { duration: 0.2 }
                    : { type: "spring", stiffness: 300, damping: 30 },
                },
              }}
            >
              <Link
                href={analysisHref(analysis.id)}
                className={`group flex items-center gap-4 p-4 sm:px-5 border-s-[3px] ${RISK_RAIL[analysis.overallRisk]} transition-colors hover:bg-warm-bg/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy`}
              >
                <span className="w-10 h-10 shrink-0 rounded-[15px] bg-purple-light text-purple flex items-center justify-center" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="20" x2="18" y2="10" />
                    <line x1="12" y1="20" x2="12" y2="4" />
                    <line x1="6" y1="20" x2="6" y2="14" />
                  </svg>
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy truncate">{GOAL_LABEL[analysis.goal]}</p>
                  <p className="text-xs text-text-secondary mt-0.5" style={NUM}>
                    {fmt(analysis.financingAmount)} ر.س · {analysis.termYears} سنوات ·{" "}
                    {formatDate(analysis.createdAt)}
                  </p>
                </div>

                <StatusBadge
                  status={RISK_STATUS[analysis.overallRisk]}
                  label={RISK_LABEL[analysis.overallRisk]}
                  size="sm"
                />

                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-text-secondary transition-transform group-hover:-translate-x-0.5"
                  aria-hidden="true"
                >
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}
    </section>
  );
}
