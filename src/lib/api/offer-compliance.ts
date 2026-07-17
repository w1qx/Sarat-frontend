"use client";

import type { IncomingOffer, OfferComplianceResult } from "@shared/types";
import { request } from "./client";

/**
 * SAMA offer-compliance check.
 *
 * The verdict and every article-cited finding are computed by the backend's PURE engine
 * (analysis/domain/offer-compliance) — the frontend never decides compliance itself, it only
 * renders what the backend returns.
 */

/** The REAL endpoint. Swap `getOfferCompliance` to this once a full IncomingOffer is available. */
export function evaluateOfferComplianceApi(
  offer: IncomingOffer,
  signal?: AbortSignal,
): Promise<OfferComplianceResult> {
  return request<OfferComplianceResult>("/offers/evaluate-compliance", {
    method: "POST",
    body: { offer },
    auth: true,
    signal,
  });
}

/**
 * MOCK compliance result — the SINGLE place mock data lives.
 *
 * TODO(backend-wiring): the offer-extraction endpoint (/chat/offer) does not yet return a FULL
 * IncomingOffer — it reads the rate/amount/term but not the admin fees, late-notice window,
 * default trigger, cure period, death exemption or schedule that the compliance engine checks.
 * Until the extractor is extended to produce a complete IncomingOffer, the offer-analysis page
 * shows this mock. To go live, replace the body of `getOfferCompliance` below with:
 *     return evaluateOfferComplianceApi(offer, signal);
 * and pass the extracted full offer. The backend + engine + route are already built and tested.
 *
 * This sample mirrors a non-compliant offer so the compliance ALERT path is exercised. Flip
 * `verdict` (and trim the failing findings) to preview the "compliant" / "review" states.
 */
export const MOCK_COMPLIANCE_RESULT: OfferComplianceResult = {
  verdict: "non_compliant",
  ruleVersion: "SAMA-SCFC-2023-07",
  checkedAt: "2026-07-17T00:00:00.000Z",
  findings: [
    {
      code: "term_cap",
      article: "المادة 4",
      status: "fail",
      severity: "high",
      message: "مدة العقد (84 شهراً) تتجاوز الحد النظامي 60 شهراً.",
    },
    {
      code: "admin_fees_cap",
      article: "المادة 11",
      status: "fail",
      severity: "high",
      message: "الرسوم الإدارية (4,500 ريال) تتجاوز الحد النظامي (1,000 ريال).",
    },
    {
      code: "early_settlement_reinvestment_cap",
      article: "المادة 10",
      status: "fail",
      severity: "high",
      message: "كلفة إعادة الاستثمار عند السداد المبكر (ربح 6 أشهر) تتجاوز الحد النظامي (3 أشهر).",
    },
    {
      code: "early_settlement_right",
      article: "المادة 10",
      status: "pass",
      severity: "high",
      message: "حق السداد المبكر متاح للمستفيد في أي وقت.",
    },
    {
      code: "late_notice_min_days",
      article: "المادة 8",
      status: "fail",
      severity: "high",
      message: "إشعار التأخر يُرسل بعد 3 أيام فقط، والنظام يشترط ألّا يقل عن 7 أيام عمل.",
    },
    {
      code: "default_min_consecutive",
      article: "المادة 8",
      status: "fail",
      severity: "high",
      message: "يُعتبر التعثر بعد قسطين فقط، والنظام يشترط 3 أقساط متتالية على الأقل.",
    },
    {
      code: "cure_grace_period",
      article: "المادة 8",
      status: "fail",
      severity: "low",
      message: "مهلة تصحيح التعثر (10 أيام) أقصر من المهلة المناسبة (30 يوماً).",
    },
    {
      code: "apr_disclosed",
      article: "المادة 5",
      status: "fail",
      severity: "high",
      message: "معدل النسبة السنوي (APR) غير مُفصح عنه, وهو إفصاح نظامي إلزامي.",
    },
    {
      code: "profit_fixed",
      article: "المادة 5",
      status: "fail",
      severity: "high",
      message: "كلفة الأجل (الربح) غير ثابتة طوال مدة العقد، والنظام يشترط ثباتها.",
    },
    {
      code: "death_disability_exemption",
      article: "المادة 16",
      status: "fail",
      severity: "high",
      message: "العقد لا يتضمّن الإعفاء عند الوفاة أو العجز الكلي، وهو حماية نظامية للمستفيد.",
    },
    {
      code: "installment_schedule_attached",
      article: "المادة 6",
      status: "fail",
      severity: "low",
      message: "جدول سداد الأقساط (الملحق رقم 1) غير مرفق بالعرض.",
    },
  ],
};

/**
 * Returns the compliance result for the offer shown on the analysis page.
 * MOCK for now (see the TODO above) — the real call is one line away.
 */
export async function getOfferCompliance(
  _offer: IncomingOffer,
  _signal?: AbortSignal,
): Promise<OfferComplianceResult> {
  // TODO(backend-wiring): return evaluateOfferComplianceApi(_offer, _signal);
  return MOCK_COMPLIANCE_RESULT;
}
