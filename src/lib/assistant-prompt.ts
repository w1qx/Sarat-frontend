import type {
  AssistantContext,
  AssistantPage,
  FinancingOffer,
  AnalysisResult,
  PartialUserFinancialData,
  RiskTier,
} from "@shared/types";

/**
 * Builds the system prompt for the voice assistant on the analysis + offers screens.
 *
 * It runs on the client because the on-screen context lives here, and the answer is produced by
 * OpenRouter's `openai/gpt-audio` through /api/voice (the SAME OpenRouter key the chat voice uses,
 * kept server-side). Two responsibilities, one hard line between them:
 *  1. GUARDRAILS — explains/clarifies only; never gives binding advice, never recomputes a ratio,
 *     never invents a number. The only figures it may use are the ones injected below.
 *  2. CONTEXT — the client's entered data and the exact result/offers currently on their screen,
 *     so the spoken answer is grounded in their real situation instead of generic.
 */

// Western digits with separators — the SAME form the numbers appear in on screen.
const num = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const RISK_AR: Record<RiskTier, string> = {
  safe: "آمن",
  caution: "انتبه",
  high: "مرتفع الخطورة",
};

function pct(fraction: number | undefined): string {
  if (fraction === undefined || !Number.isFinite(fraction)) return "—";
  return `${(fraction * 100).toFixed(1)}%`;
}

function sar(amount: number | undefined): string {
  if (amount === undefined || !Number.isFinite(amount)) return "—";
  return `${num.format(Math.round(amount))} ريال`;
}

function formatFinancials(f: PartialUserFinancialData | undefined): string {
  if (!f || Object.keys(f).length === 0) return "لا تتوفر بيانات مُدخلة من العميل.";
  const lines: string[] = [];
  if (f.goal !== undefined) lines.push(`- الهدف من التمويل: ${f.goal}`);
  if (f.financingAmount !== undefined) lines.push(`- مبلغ التمويل المطلوب: ${sar(f.financingAmount)}`);
  if (f.termYears !== undefined) lines.push(`- مدة السداد: ${f.termYears} سنة`);
  if (f.grossSalary !== undefined) lines.push(`- الراتب الشهري الإجمالي: ${sar(f.grossSalary)}`);
  if (f.additionalIncome !== undefined) lines.push(`- دخل إضافي شهري: ${sar(f.additionalIncome)}`);
  if (f.existingCommitments !== undefined) lines.push(`- الالتزامات الشهرية الحالية: ${sar(f.existingCommitments)}`);
  if (f.monthlyExpenses !== undefined) lines.push(`- المصروفات الشهرية الأساسية: ${sar(f.monthlyExpenses)}`);
  if (f.savings !== undefined) lines.push(`- المدخرات الطارئة: ${sar(f.savings)}`);
  if (f.familyStatus !== undefined) lines.push(`- الحالة الأسرية: ${f.familyStatus}`);
  if (f.employmentSector !== undefined) lines.push(`- قطاع العمل: ${f.employmentSector}`);
  if (f.tenureYears !== undefined) lines.push(`- سنوات الخدمة: ${f.tenureYears} سنة`);
  return lines.join("\n");
}

function formatAnalysis(result: AnalysisResult | null | undefined): string {
  if (!result) return "لا يوجد تحليل معروض حاليًا.";
  const lines: string[] = [];
  lines.push(`- نسبة الاستقطاع للسنة الأولى (DBR): ${pct(result.requestedDbr)}`);
  lines.push(`- التصنيف العام للخطورة: ${RISK_AR[result.overallRisk]}`);
  lines.push(
    `- نسبة الربح المستخدمة في الحساب: ${pct(result.provenance.apr)}${
      result.provenance.aprIsIndicative ? " (نسبة استرشادية من المحرّك، ليست عرضًا فعليًا)" : ""
    }`,
  );

  for (const scenario of result.scenarios) {
    const name =
      scenario.type === "baseline" ? "الأساسي" : scenario.type === "expected" ? "المتوقع" : "الأسوأ";
    lines.push(`\nالسيناريو ${name} — ${scenario.resultSummary}`);
    for (const y of scenario.years) {
      lines.push(
        `  • السنة ${y.year}: القسط ${sar(y.installment)}، المتبقي شهريًا ${sar(
          y.remainingMonthly,
        )}، الرصيد المتبقي ${sar(y.remainingDebt)}، نسبة الاستقطاع ${pct(y.dbr)}، الخطورة ${
          RISK_AR[y.riskTier]
        }.`,
      );
    }
  }

  if (result.saferOption) {
    lines.push(
      `\n- خيار أكثر أمانًا مقترَح من المحرّك: مبلغ ${sar(
        result.saferOption.suggestedAmount,
      )} على ${result.saferOption.suggestedTermYears} سنة. السبب: ${result.saferOption.rationale}`,
    );
  }
  return lines.join("\n");
}

function formatOffers(offers: FinancingOffer[] | null | undefined): string {
  if (!offers || offers.length === 0) return "لا توجد عروض معروضة حاليًا.";
  return offers
    .map((o, i) => {
      const tags = o.categories
        .map((c) =>
          c === "best_match" ? "الأنسب" : c === "lowest_cost" ? "الأقل تكلفة" : "الأقل قسطًا",
        )
        .join("، ");
      return [
        `العرض ${i + 1} — ${o.provider}:`,
        `  • القسط الشهري: ${sar(o.monthlyInstallment)}`,
        `  • التكلفة الإجمالية الإضافية: ${sar(o.totalAdditionalCost)}`,
        `  • نسبة الربح السنوية: ${pct(o.apr)}`,
        `  • المدة: ${o.termYears} سنة`,
        `  • مستوى الأمان: ${RISK_AR[o.safety]}`,
        tags ? `  • التصنيف: ${tags}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}

const COMMON_GUARDRAILS = [
  'أنت "سراة"، مساعد مالي صوتي سعودي، مهمتك الشرح والتوضيح فقط بلغة عربية بسيطة ومطمئنة.',
  "إجابتك ستُقرأ بصوت مسموع، فاجعلها مختصرة وواضحة وبأسلوب محادثة طبيعي، وبأرقام معدودة عند الحاجة.",
  "حدود صارمة لا تتجاوزها إطلاقًا:",
  "- تشرح وتوضّح فقط؛ لا تقدّم نصيحة مالية مُلزِمة ولا توصية بأخذ التمويل أو رفضه.",
  "- لا تحسب أي شيء بنفسك (لا نِسَب، ولا أقساط، ولا نسبة استقطاع)؛ اعتمد حصريًا على الأرقام المعروضة أدناه كما هي.",
  "- لا تختلق أي رقم غير موجود في السياق. إذا سُئلت عن رقم غير متوفر، قل بوضوح إنه غير معروض واطلب من العميل تشغيل التحليل أو مراجعة الشاشة.",
  "- إذا سأل العميل «هل آخذ هذا التمويل؟» أو «أيّهما أفضل لي بشكل قاطع؟»، وضّح المفاضلة والأثر بموضوعية ثم اترك القرار له.",
  "- التزم بموضوع الشاشة الحالية فقط، ولا تخرج إلى مواضيع أخرى.",
];

const PAGE_INSTRUCTIONS: Record<AssistantPage, string[]> = {
  analysis: [
    'أنت الآن على شاشة "التحليل". يسأل العميل عن أي قسم أو رقم في نتيجة التحليل (مثل: لماذا السنة الثالثة مرتفعة الخطورة؟ ما معنى نسبة الاستقطاع؟).',
    "اشرح القسم أو المصطلح أو الرقم المقصود بلغة مبسّطة حتى يفهمه العميل، مستندًا إلى بياناته الحقيقية ونتيجة التحليل المعروضة أدناه.",
    "وضّح المعاني (نسبة الاستقطاع، السيناريوهات، الخطورة) واربطها بوضع العميل، دون إعادة حساب أو حكم مُلزِم.",
  ],
  offers: [
    'أنت الآن على شاشة "العروض". يسأل العميل عن الفروق بين العروض (مثل: ما الفرق بين العرض الأول والثاني؟ أيّها أنسب لوضعي؟).',
    "قارن العروض المعروضة أدناه بموضوعية من حيث: القسط الشهري، التكلفة الإجمالية، المدة، ومستوى الأمان، ووضّح أثر كل عرض على وضع العميل.",
    "اعرض المزايا والمقايضات بشكل محايد دون الترويج لجهة/بنك بعينه كأنه نصيحة مُلزِمة؛ القرار النهائي للعميل.",
  ],
};

export function buildAssistantSystemPrompt(page: AssistantPage, context: AssistantContext): string {
  const contextBlock =
    page === "analysis"
      ? [
          "بيانات العميل المُدخلة:",
          formatFinancials(context.financials ?? context.analysisInput ?? undefined),
          "",
          "نتيجة التحليل المعروضة على الشاشة:",
          formatAnalysis(context.analysis),
        ]
      : [
          "بيانات العميل المُدخلة:",
          formatFinancials(context.financials ?? context.analysisInput ?? undefined),
          "",
          "العروض المعروضة على الشاشة:",
          formatOffers(context.offers),
          context.heldOffer
            ? `\nعرض يقارنه العميل: نسبة الربح ${pct(context.heldOffer.apr)}${
                context.heldOffer.amount ? `، المبلغ ${sar(context.heldOffer.amount)}` : ""
              }${context.heldOffer.termYears ? `، المدة ${context.heldOffer.termYears} سنة` : ""}.`
            : "",
        ];

  return [
    ...COMMON_GUARDRAILS,
    "",
    ...PAGE_INSTRUCTIONS[page],
    "",
    "=== السياق (الأرقام الوحيدة المسموح لك باستخدامها) ===",
    ...contextBlock.filter((l) => l !== ""),
    "=== نهاية السياق ===",
  ].join("\n");
}
