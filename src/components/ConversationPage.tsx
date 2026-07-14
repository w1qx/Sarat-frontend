"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useAppStore, REQUIRED_FIELDS, completeInput } from "@/store/useAppStore";
import { getQuestions, type ScopedQuestion } from "@/lib/api/chat";
import { getFeatureFlags } from "@/lib/api/feature-flags";
import { ApiError } from "@/lib/api/client";
import { toast } from "@/lib/toast";
import { Logo } from "@/components/ui/logo";
import { GridPattern } from "@/components/ui/page-backdrop";
import type { UserFinancialData } from "@shared/types";
import {
  motion,
  useMotionValue,
  useMotionTemplate,
  useAnimationFrame,
} from "framer-motion";

/* ------------------------------------------------------------------ */
/* Value handling                                                      */
/* ------------------------------------------------------------------ */

/** Fields the backend types as numbers; everything else is an enum answered by quick reply. */
const NUMERIC_FIELDS = new Set<keyof UserFinancialData>([
  "financingAmount",
  "termYears",
  "grossSalary",
  "additionalIncome",
  "existingCommitments",
  "monthlyExpenses",
  "savings",
  "tenureYears",
]);

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits → ASCII, so Number() can parse what was typed. */
function toAsciiDigits(val: string): string {
  return val
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

function parseNumber(val: string): number | null {
  const digits = toAsciiDigits(val).replace(/[^0-9]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

/**
 * The backend's bounds, mirrored so a bad answer is caught AT THE QUESTION instead of being
 * accepted here and rejected by the API at submit time with an opaque "Invalid request body".
 * Financing amount and salary must be > 0; the term must be at least one year.
 */
const BOUNDS: Partial<Record<keyof UserFinancialData, { min: number; max: number; msg: string }>> = {
  financingAmount: { min: 1, max: 10_000_000, msg: "أدخل مبلغاً أكبر من صفر (حتى 10,000,000 ريال)." },
  termYears: { min: 1, max: 30, msg: "مدة السداد يجب أن تكون بين سنة و30 سنة." },
  grossSalary: { min: 1, max: 1_000_000, msg: "أدخل راتباً أكبر من صفر." },
  additionalIncome: { min: 0, max: 1_000_000, msg: "أدخل مبلغاً بين 0 و1,000,000 ريال." },
  existingCommitments: { min: 0, max: 1_000_000, msg: "أدخل مبلغاً بين 0 و1,000,000 ريال." },
  monthlyExpenses: { min: 0, max: 1_000_000, msg: "أدخل مبلغاً بين 0 و1,000,000 ريال." },
  savings: { min: 0, max: 10_000_000, msg: "أدخل مبلغاً بين 0 و10,000,000 ريال." },
  tenureYears: { min: 0, max: 60, msg: "مدة الخدمة يجب أن تكون بين 0 و60 سنة." },
};

/** Returns an Arabic error, or null when the value is acceptable to the backend. */
function validate(field: keyof UserFinancialData, value: number): string | null {
  const b = BOUNDS[field];
  if (!b) return null;
  if (!Number.isInteger(value) || value < b.min || value > b.max) return b.msg;
  return null;
}

function formatNumber(val: string | number): string {
  const n = typeof val === "number" ? val : parseNumber(val);
  return n === null ? "" : n.toLocaleString("en-US");
}

/** Fields measured in years read badly with a ريال suffix. */
const YEAR_FIELDS = new Set<keyof UserFinancialData>(["termYears", "tenureYears"]);

interface ChatMessage {
  type: "bot" | "user";
  text: string;
  questionIndex?: number;
}

export default function ConversationPage() {
  const containerRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top } = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - left);
    mouseY.set(e.clientY - top);
  };

  const gridOffsetX = useMotionValue(0);
  const gridOffsetY = useMotionValue(0);

  useAnimationFrame(() => {
    gridOffsetX.set((gridOffsetX.get() + 0.5) % 40);
    gridOffsetY.set((gridOffsetY.get() + 0.5) % 40);
  });

  const maskImage = useMotionTemplate`radial-gradient(300px circle at ${mouseX}px ${mouseY}px, black, transparent)`;

  const {
    currentQuestion,
    setCurrentQuestion,
    answers,
    setAnswer,
    chatStarted,
    setChatStarted,
    setReviewMode,
    reviewMode,
    setIsAnalyzing,
  } = useAppStore();

  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  /* --- The questions come from the backend. There is no local list. --- */
  const [questions, setQuestions] = useState<ScopedQuestion[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openBanking, setOpenBanking] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    getQuestions(controller.signal)
      .then(setQuestions)
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setLoadError(
          e instanceof ApiError ? e.message : "تعذّر تحميل الأسئلة من الخادم.",
        );
      });

    // The SAMA / open-banking import is a backend capability, not a UI toggle: if the flag is
    // off there is nothing to import, and we must not pretend otherwise.
    getFeatureFlags(controller.signal)
      .then((flags) => setOpenBanking(flags.find((f) => f.key === "open_banking")?.enabled ?? false))
      .catch(() => setOpenBanking(false));

    return () => controller.abort();
  }, []);

  const totalQuestions = questions?.length ?? REQUIRED_FIELDS.length;
  const currentQ = questions?.[currentQuestion];
  const progress = (currentQuestion / totalQuestions) * 100;

  /** field → value → Arabic label, built from the backend's own quick replies. */
  const labelFor = useMemo(() => {
    const map = new Map<string, Map<string, string>>();
    for (const q of questions ?? []) {
      if (!q.quickReplies) continue;
      map.set(q.field, new Map(q.quickReplies.map((r) => [r.value, r.ar])));
    }
    return (field: keyof UserFinancialData, value: unknown): string => {
      const enumLabel = map.get(field)?.get(String(value));
      if (enumLabel) return enumLabel;
      if (typeof value === "number") {
        return YEAR_FIELDS.has(field)
          ? `${formatNumber(value)} ${value === 2 ? "سنتان" : "سنة"}`
          : `${formatNumber(value)} ريال`;
      }
      return value === undefined || value === null || value === "" ? "—" : String(value);
    };
  }, [questions]);

  const isNumericQ = currentQ ? NUMERIC_FIELDS.has(currentQ.field) : false;

  /** The input tells the user what it wants, rather than letting them discover it by failing. */
  const inputPlaceholder = !currentQ
    ? "اكتب إجابتك هنا..."
    : isNumericQ
      ? YEAR_FIELDS.has(currentQ.field)
        ? "اكتب عدد السنوات..."
        : "اكتب المبلغ بالريال..."
      : "اكتب إجابتك أو اختر من الخيارات...";

  const inputHint = useMemo(() => {
    if (!currentQ) return null;

    if (isNumericQ) {
      const b = BOUNDS[currentQ.field];
      if (!b) return null;
      return YEAR_FIELDS.has(currentQ.field)
        ? `القيمة المقبولة: من ${b.min} إلى ${b.max} سنة.`
        : `القيمة المقبولة: من ${b.min.toLocaleString("en-US")} إلى ${b.max.toLocaleString("en-US")} ريال.`;
    }

    if (currentQ.quickReplies) return "اختر أحد الخيارات بالأعلى، أو اكتبه كما هو.";
    return null;
  }, [currentQ, isNumericQ]);

  const scrollToBottom = useCallback(() => {
    // block:"nearest" keeps the scroll inside the message list — the default ("start")
    // also scrolls every ancestor, which drags the whole page.
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Each new question hands the caret straight back to the user.
  useEffect(() => {
    if (chatStarted && !reviewMode) inputRef.current?.focus();
  }, [currentQuestion, chatStarted, reviewMode]);

  const handleStart = () => {
    if (!questions || questions.length === 0) return;
    setChatStarted(true);
    setMessages([{ type: "bot", text: questions[0].ar, questionIndex: 0 }]);
  };

  /** Commits one typed answer and advances, or flips to review when the last field is in. */
  const commit = (field: keyof UserFinancialData, value: string | number, display: string) => {
    setAnswer(field, value as never);

    const next = currentQuestion + 1;
    const newMessages: ChatMessage[] = [...messages, { type: "user", text: display }];

    if (questions && next < questions.length) {
      newMessages.push({ type: "bot", text: questions[next].ar, questionIndex: next });
      setCurrentQuestion(next);
    } else {
      setReviewMode(true);
    }

    setMessages(newMessages);
    setInputValue("");
  };

  const handleQuickReply = (value: string, label: string) => {
    if (!currentQ) return;
    commit(currentQ.field, value, label);
  };

  const handleSend = () => {
    if (!currentQ) return;
    const raw = inputValue.trim();
    if (!raw) return;

    if (NUMERIC_FIELDS.has(currentQ.field)) {
      const n = parseNumber(raw);
      if (n === null) {
        toast.error("من فضلك اكتب رقماً.");
        return;
      }

      const invalid = validate(currentQ.field, n);
      if (invalid) {
        toast.error(invalid);
        return;
      }

      commit(currentQ.field, n, labelFor(currentQ.field, n));
      return;
    }

    // A non-numeric field is an enum: only its quick replies are valid values.
    const match = currentQ.quickReplies?.find((r) => r.ar === raw || r.value === raw);
    if (!match) {
      toast.error("اختر أحد الخيارات المعروضة.");
      return;
    }
    commit(currentQ.field, match.value, match.ar);
  };

  /* --- Voice input --- */
  const startListening = () => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRecognition = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("ميزة الإملاء الصوتي غير مدعومة في متصفحك.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.lang = "ar-SA";
    rec.interimResults = false;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => {
      toast.error("حدث خطأ أثناء التعرف على الصوت.");
      setIsListening(false);
    };
    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (!transcript) return;
      setInputValue((prev) =>
        currentQ && NUMERIC_FIELDS.has(currentQ.field)
          ? formatNumber(transcript)
          : prev + transcript,
      );
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      startListening();
    }
  };

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const handleAnalyze = () => {
    const input = completeInput(answers);
    if (!input) {
      toast.error("لم تكتمل البيانات بعد.");
      return;
    }

    // Re-check every collected number against the backend's bounds. A value edited from the
    // review screen (or left over from an earlier run) must not reach the API and come back
    // as an opaque 400 — send the user to the offending question instead.
    for (const [idx, q] of (questions ?? []).entries()) {
      if (!NUMERIC_FIELDS.has(q.field)) continue;
      const invalid = validate(q.field, input[q.field] as number);
      if (invalid) {
        toast.error(invalid);
        setReviewMode(false);
        setCurrentQuestion(idx);
        setMessages((m) => [...m, { type: "bot", text: q.ar, questionIndex: idx }]);
        return;
      }
    }

    // AnalyzingOverlay owns the request itself — see its comment.
    setReviewMode(false);
    setIsAnalyzing(true);
  };

  const restart = () => {
    setReviewMode(false);
    setCurrentQuestion(0);
    setMessages(questions ? [{ type: "bot", text: questions[0].ar, questionIndex: 0 }] : []);
  };

  /* ------------------------------------------------------------------ */
  /* Welcome / loading / error                                           */
  /* ------------------------------------------------------------------ */

  if (!chatStarted) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 overflow-hidden">
        <div className="w-full max-w-lg text-center animate-fade-in-up">
          <div className="w-16 h-16 rounded-full bg-navy flex items-center justify-center mx-auto mb-6 shadow-sm">
            <Logo className="w-11 h-11 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy mb-4">أهلًا، أنا سراة</h1>
          <p className="text-text-secondary text-sm sm:text-lg leading-relaxed mb-2 px-2">
            سأطرح عليك {totalQuestions} أسئلة قصيرة لفهم قرارك التمويلي، ثم أوضح لك كيف قد يؤثر في
            وضعك المالي خلال السنوات القادمة.
          </p>
          <p className="text-text-secondary text-xs sm:text-sm leading-relaxed mb-8 px-2">
            التحليل يُحسب على خادم سراة وفق قواعد مؤسسة النقد، ويُحفظ في حسابك.
          </p>

          {loadError ? (
            <div role="alert" className="rounded-[20px] border border-danger/30 bg-danger-bg p-5">
              <p className="text-sm font-semibold text-danger mb-3">{loadError}</p>
              <button
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-6 bg-orange hover:bg-orange-hover text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : (
            <button
              onClick={handleStart}
              disabled={!questions}
              className="bg-orange hover:bg-orange-hover disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-8 py-3.5 rounded-full text-lg transition-colors min-h-[48px] cursor-pointer"
            >
              {questions ? "ابدأ التحليل" : "جارٍ التحميل…"}
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /* Chat + review                                                       */
  /* ------------------------------------------------------------------ */

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="flex-1 min-h-0 flex items-center justify-center w-full relative overflow-hidden bg-[#faf8f5] animate-fade-in -mt-[var(--nav-h)] pt-[calc(var(--nav-h)+12px)] pb-3"
    >
      <div className="absolute -inset-y-96 inset-x-0 z-0 opacity-[0.25] pointer-events-none">
        <GridPattern offsetX={gridOffsetX} offsetY={gridOffsetY} />
      </div>
      <motion.div
        className="absolute -inset-y-96 inset-x-0 z-0 opacity-80 pointer-events-none"
        style={{ maskImage, WebkitMaskImage: maskImage }}
      >
        <GridPattern offsetX={gridOffsetX} offsetY={gridOffsetY} />
      </motion.div>
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute right-[-10%] top-[-10%] w-[35%] h-[35%] rounded-full bg-orange/15 blur-[120px]" />
        <div className="absolute left-[-10%] bottom-[-15%] w-[35%] h-[35%] rounded-full bg-navy/10 blur-[120px]" />
      </div>

      {reviewMode ? (
        <div className="flex w-[92%] max-w-[820px] max-h-full relative bg-slate-50/95 border border-border rounded-[32px] p-4 md:p-5 shadow-[0_25px_60px_rgba(8,47,62,0.15)] z-10 animate-fade-in-up mx-auto" dir="rtl">
          <div className="flex-1 min-w-0 bg-white rounded-[24px] border border-border/85 shadow-[0_15px_40px_rgba(8,47,62,0.08)] p-5 sm:p-6 overflow-y-auto">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-full bg-navy flex items-center justify-center shrink-0">
                <Logo className="w-7 h-7 text-white" />
              </div>
              <div>
                <p className="font-semibold text-navy">اكتملت المعلومات الأساسية</p>
                <p className="text-sm text-text-secondary">راجع بياناتك قبل أن أبدأ التحليل.</p>
              </div>
            </div>

            <div className="space-y-2">
              {(questions ?? []).map((q, idx) => (
                <div
                  key={q.field}
                  className="flex items-center justify-between py-2.5 px-3.5 rounded-[20px] bg-warm-bg"
                >
                  <span className="text-sm text-text-secondary">{q.ar}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-navy">
                      {labelFor(q.field, answers[q.field])}
                    </span>
                    <button
                      onClick={() => {
                        setReviewMode(false);
                        setCurrentQuestion(idx);
                        setMessages((m) => [...m, { type: "bot", text: q.ar, questionIndex: idx }]);
                      }}
                      aria-label={`تعديل ${q.ar}`}
                      className="text-text-secondary hover:text-orange transition-colors p-1 cursor-pointer"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mt-6">
              <button
                onClick={handleAnalyze}
                className="bg-orange hover:bg-orange-hover text-white font-semibold px-6 py-3.5 rounded-full text-base transition-colors flex-1 min-h-[48px] cursor-pointer"
              >
                تحليل قراري
              </button>
              <button
                onClick={restart}
                className="border border-border text-navy font-medium px-6 py-3.5 rounded-full text-base transition-colors hover:bg-warm-bg min-h-[48px] cursor-pointer"
              >
                تعديل الإجابات
              </button>
            </div>
          </div>
        </div>
      ) : (
        // h-[680px] is the card's real size. (h-full collapses it: as a centered flex item, a
        // percentage height has nothing definite to resolve against.) max-h-full keeps it inside
        // the viewport on a short window.
        <div className="flex flex-col md:flex-row items-stretch w-[92%] max-w-[1100px] h-[680px] max-h-full relative bg-slate-50/95 border border-border rounded-[32px] p-4 md:p-5 gap-4 md:gap-5 shadow-[0_25px_60px_rgba(8,47,62,0.15)] z-10" dir="rtl">
          {/* Sidebar — your data as it is collected. Nothing here is invented. */}
          <aside className="w-full md:w-[280px] flex flex-col text-right justify-between shrink-0">
            <div>
              <div className="flex items-center gap-3.5 mb-5 justify-start">
                <img src="/sama.svg" className="w-[130px] h-auto object-contain shrink-0 mix-blend-multiply" alt="SAMA logo" />
                <div className="border-r border-border/80 pr-3.5 py-0.5 text-right">
                  <h3 className="font-bold text-xs text-navy">ساما (SAMA)</h3>
                  <p className="text-[9.5px] text-text-secondary leading-tight mt-0.5">
                    البنك المركزي السعودي
                  </p>
                </div>
              </div>

              <div className="bg-white border border-border/70 rounded-[20px] p-4 mb-4 shadow-[0_6px_20px_-8px_rgba(8,47,62,0.18)]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-navy/5 text-navy flex items-center justify-center shrink-0" aria-hidden="true">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <polyline points="9 12 11 14 15 10" />
                      </svg>
                    </span>
                    <span className="text-xs font-bold text-navy truncate">حالة الربط</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                      openBanking
                        ? "bg-safe-bg text-safe border-safe/20"
                        : "bg-warm-bg text-text-secondary border-border"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${openBanking ? "bg-safe animate-pulse" : "bg-text-secondary/50"}`} />
                    {openBanking ? "الربط المباشر مفعّل" : "الربط المباشر غير مفعّل"}
                  </span>
                </div>

                <p className="text-[11px] text-text-secondary leading-relaxed pt-2.5 border-t border-border/60">
                  {openBanking
                    ? "سيتم استيراد بياناتك المالية رسمياً عبر الربط المباشر الموحد (ساما)."
                    : "الربط المباشر مع الجهات المالية غير مفعّل بعد، لذلك نعتمد على البيانات التي تدخلها بنفسك."}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                  بياناتك حتى الآن:
                </p>

                <div className="space-y-1.5">
                  {(questions ?? [])
                    .filter((q) => answers[q.field] !== undefined)
                    .map((q) => (
                      <div
                        key={q.field}
                        className="flex items-center justify-between gap-2 p-2.5 px-4 rounded-[20px] text-xs bg-white/50 border border-border/40 text-navy"
                      >
                        <span className="text-text-secondary truncate">{shortLabel(q.field)}</span>
                        <span className="font-semibold shrink-0" style={{ fontVariantNumeric: "tabular-nums" }}>
                          {labelFor(q.field, answers[q.field])}
                        </span>
                      </div>
                    ))}
                  {REQUIRED_FIELDS.every((f) => answers[f] === undefined) && (
                    <p className="text-[11px] text-text-secondary leading-relaxed">
                      ستظهر إجاباتك هنا أولاً بأول.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 bg-navy/5 border border-navy/10 rounded-[20px] p-2.5 px-3.5 flex items-center gap-2 justify-end">
              <span className="text-[10.5px] text-navy font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                {Object.keys(answers).length} من {totalQuestions} مكتملة
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-navy animate-pulse" />
            </div>
          </aside>

          {/* Chat */}
          <div className="flex-1 flex flex-col min-w-0 bg-white rounded-[24px] border border-border/85 shadow-[0_15px_40px_rgba(8,47,62,0.08)] overflow-hidden">
            <header className="flex items-center justify-between gap-4 border-b border-border/60 px-5 py-4 bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-navy flex items-center justify-center shrink-0">
                  <Logo className="w-6 h-6 text-white" />
                </div>
                <div className="space-y-0.5 text-right">
                  <div className="flex items-center gap-2 font-bold text-sm text-navy">
                    سراة المساعد المالي
                  </div>
                  <div className="flex items-center gap-1.5 text-text-secondary text-xs">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-safe bg-safe-bg px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-safe animate-pulse" />
                      مباشر الآن
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className="text-xs text-text-secondary font-medium" style={{ fontVariantNumeric: "tabular-nums" }}>
                  السؤال {Math.min(currentQuestion + 1, totalQuestions)} من {totalQuestions}
                </span>
                <div className="w-24 h-1 bg-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-navy rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-warm-bg/20">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex gap-3 ${msg.type === "user" ? "justify-start" : "justify-end"}`}
                >
                  {msg.type === "bot" ? (
                    <>
                      <div className="max-w-[80%]">
                        <div className="bg-white border border-border rounded-3xl px-5 py-4 shadow-sm text-right">
                          <p className="text-navy font-semibold leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-navy shrink-0 flex items-center justify-center mt-1">
                        <Logo className="w-5 h-5 text-white" />
                      </div>
                    </>
                  ) : (
                    <div className="bg-navy text-white rounded-3xl px-5 py-3 max-w-[75%] text-sm shadow-sm text-right">
                      {msg.text}
                    </div>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Answer area.
                The input is ALWAYS visible — quick replies are shortcuts above it, not a
                replacement for it, so the user can always see where to type and what is
                accepted. Enum questions still only accept one of their options; typing a
                label (or its value) works, and anything else is rejected with a message. */}
            <div className="border-t border-border/60 p-4 bg-white shrink-0 space-y-3">
              {currentQ?.quickReplies && (
                <div className="flex flex-wrap gap-2 justify-end">
                  {currentQ.quickReplies.map((opt) => {
                    const chosen = answers[currentQ.field] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() => handleQuickReply(opt.value, opt.ar)}
                        className={`px-4 py-2.5 rounded-full text-xs font-semibold min-h-[40px] border transition-colors cursor-pointer ${
                          chosen
                            ? "bg-navy text-white border-navy"
                            : "bg-warm-bg border-border/80 text-navy hover:border-navy/40 hover:bg-white"
                        }`}
                      >
                        {opt.ar}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex gap-2 items-center">
                <button
                  onClick={handleSend}
                  disabled={!inputValue.trim()}
                  aria-label="إرسال"
                  className="bg-orange hover:bg-orange-hover disabled:opacity-40 disabled:cursor-not-allowed text-white p-3.5 rounded-full transition-colors min-h-[52px] min-w-[52px] flex items-center justify-center cursor-pointer active:scale-95 shrink-0 shadow-sm"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="-scale-x-100" aria-hidden="true">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>

                <div className="relative flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode={isNumericQ ? "numeric" : "text"}
                    value={inputValue}
                    onChange={(e) =>
                      setInputValue(isNumericQ ? formatNumber(e.target.value) : e.target.value)
                    }
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    placeholder={inputPlaceholder}
                    aria-label={currentQ?.ar ?? "إجابتك"}
                    className="w-full bg-warm-bg border border-border/80 rounded-full ps-16 pe-6 py-4 text-base text-navy font-semibold placeholder:text-text-secondary/50 focus:outline-none focus:bg-white focus:border-navy/30 focus:ring-2 focus:ring-navy/5 min-h-[52px] text-right transition-all"
                  />
                  <button
                    type="button"
                    onClick={toggleListening}
                    aria-label="الإملاء الصوتي"
                    className={`absolute start-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all duration-200 cursor-pointer ${
                      isListening
                        ? "bg-danger text-white animate-pulse"
                        : "text-text-secondary hover:text-navy hover:bg-warm-bg/80"
                    }`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* What this field will accept — shown, not discovered by being rejected. */}
              {inputHint && (
                <p className="text-[11px] text-text-secondary text-right px-1" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {inputHint}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Compact labels for the sidebar; the full question text is too long for a 280px column. */
function shortLabel(field: keyof UserFinancialData): string {
  const labels: Record<keyof UserFinancialData, string> = {
    goal: "الهدف",
    financingAmount: "مبلغ التمويل",
    termYears: "مدة السداد",
    grossSalary: "الراتب الشهري",
    additionalIncome: "دخل إضافي",
    existingCommitments: "الالتزامات",
    monthlyExpenses: "المصروفات",
    familyStatus: "الحالة الأسرية",
    savings: "المدخرات",
    employmentSector: "قطاع العمل",
    tenureYears: "مدة الخدمة",
  };
  return labels[field];
}

/* Minimal typings for the Web Speech API, which TS does not ship. */
interface SpeechRecognitionLike {
  continuous: boolean;
  lang: string;
  interimResults: boolean;
  onstart: () => void;
  onend: () => void;
  onerror: () => void;
  onresult: (event: { results: Array<Array<{ transcript: string }>> }) => void;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
