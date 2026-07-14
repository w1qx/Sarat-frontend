"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useAppStore } from "@/store/useAppStore";
import { questions } from "@/data/questions";
import { toast } from "@/lib/toast";
import { Logo } from "@/components/ui/logo";
import { GridPattern } from "@/components/ui/page-backdrop";
import { 
  motion, 
  useMotionValue, 
  useMotionTemplate, 
  useAnimationFrame 
} from "framer-motion";

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits → ASCII, so Number() can parse
 *  anything the user typed or picked from an option. */
function toAsciiDigits(val: string): string {
  return val
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

function formatNumber(val: string): string {
  const num = toAsciiDigits(val).replace(/[^0-9]/g, "");
  if (!num) return "";
  return Number(num).toLocaleString("en-US");
}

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

  const speedX = 0.5; 
  const speedY = 0.5;

  useAnimationFrame(() => {
    const currentX = gridOffsetX.get();
    const currentY = gridOffsetY.get();
    gridOffsetX.set((currentX + speedX) % 40);
    gridOffsetY.set((currentY + speedY) % 40);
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
  const [subAnswers, setSubAnswers] = useState<Record<string, string>>({});
  const [whyOpen, setWhyOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [samaConnected, setSamaConnected] = useState(true);

  const SAMA_QUESTIONS = ["salary", "obligations", "work"];
  const activeQuestions = questions.filter(
    (q) => !(samaConnected && SAMA_QUESTIONS.includes(q.id))
  );

  const totalQuestions = activeQuestions.length;
  const currentQ = activeQuestions[currentQuestion];
  const progress = (currentQuestion / totalQuestions) * 100;

  const scrollToBottom = useCallback(() => {
    // block:"nearest" keeps the scroll inside the message list — the default
    // ("start") also scrolls every ancestor, which drags the whole page.
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleStart = () => {
    setChatStarted(true);
    if (samaConnected) {
      setAnswer("salary", "12000");
      setAnswer("obligations", "1000");
      setAnswer("work", "حكومي، سنتان");
    }
    setMessages([
      {
        type: "bot",
        text: activeQuestions[0].text,
        questionIndex: 0,
      },
    ]);
  };

  const handleOptionClick = (value: string, label: string) => {
    if (value === "") {
      inputRef.current?.focus();
      return;
    }
    const q = activeQuestions[currentQuestion];
    const finalVal = q.isNumericInput ? formatNumber(value) : label;
    handleSend(finalVal);
  };

  const handleSubAnswer = (subId: string, value: string) => {
    setSubAnswers((prev) => ({ ...prev, [subId]: value }));
  };

  const handleSend = (overrideValue?: string) => {
    const q = activeQuestions[currentQuestion];
    let finalValue = overrideValue !== undefined ? overrideValue.trim() : inputValue.trim();

    if (q.subQuestions) {
      if (q.subQuestions.some((sq) => !subAnswers[sq.id])) return;
      finalValue = q.subQuestions.map((sq) => subAnswers[sq.id]).join("، ");
      setAnswer(q.id, finalValue);
    } else {
      if (!finalValue) return;
      // Numeric questions store bare ASCII digits so they can be parsed later.
      // Text answers keep their spaces — stripping them produced "شراءسيارة".
      const stored = q.isNumericInput
        ? toAsciiDigits(finalValue).replace(/[^0-9]/g, "")
        : finalValue;
      setAnswer(q.id, stored);
    }

    const newMessages: ChatMessage[] = [
      ...messages,
      { type: "user", text: finalValue },
    ];

    const nextQ = currentQuestion + 1;
    if (nextQ < activeQuestions.length) {
      newMessages.push({
        type: "bot",
        text: activeQuestions[nextQ].text,
        questionIndex: nextQ,
      });
      setCurrentQuestion(nextQ);
    } else {
      setReviewMode(true);
    }

    setMessages(newMessages);
    setInputValue("");
    setSubAnswers({});
    setWhyOpen(false);
  };

  // Voice Input Speech Recognition (On-Demand Activation)
  const startListening = () => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast.error("ميزة الإملاء الصوتي غير مدعومة في متصفحك. يرجى استخدام متصفح يدعمها مثل Google Chrome.");
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.lang = "ar-SA";
      rec.interimResults = false;

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        if (event.error === 'not-allowed') {
          toast.error("يرجى السماح بالوصول إلى الميكروفون من إعدادات المتصفح.");
        } else {
          toast.error("حدث خطأ أثناء التعرف على الصوت. يرجى المحاولة مرة أخرى.");
        }
        setIsListening(false);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputValue((prev) => {
            const spaced = prev ? prev + " " : "";
            const q = activeQuestions[currentQuestion];
            if (q?.isNumericInput) {
              const parsedNumber = transcript.replace(/[^0-9]/g, "");
              if (parsedNumber) {
                return formatNumber(parsedNumber);
              }
            }
            return prev + transcript;
          });
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      console.error(err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error(e);
      }
    }
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Pre-select government sector by default
  useEffect(() => {
    if (currentQ?.id === "work" && !subAnswers["sector"]) {
      setSubAnswers((prev) => ({ ...prev, sector: "حكومي" }));
    }
  }, [currentQuestion, currentQ, subAnswers]);

  const toggleSama = () => {
    const newState = !samaConnected;
    setSamaConnected(newState);
    setCurrentQuestion(0);
    setInputValue("");
    setSubAnswers({});
    setWhyOpen(false);

    if (newState) {
      setAnswer("salary", "12000");
      setAnswer("obligations", "1000");
      setAnswer("work", "حكومي، سنتان");
      const tempActive = questions.filter(q => !SAMA_QUESTIONS.includes(q.id));
      setMessages([
        {
          type: "bot",
          text: tempActive[0].text,
          questionIndex: 0,
        },
      ]);
    } else {
      setAnswer("salary", "");
      setAnswer("obligations", "");
      setAnswer("work", "");
      setMessages([
        {
          type: "bot",
          text: questions[0].text,
          questionIndex: 0,
        },
      ]);
    }
  };

  // Hand off to AnalyzingOverlay, which runs the steps and advances to step 2.
  // Keeping the timer here was the bug: this component unmounts the instant the
  // overlay renders, so whoever waited here was waiting inside a dead component.
  const handleAnalyze = () => {
    setReviewMode(false);
    setIsAnalyzing(true);
  };

  const summaryFields = [
    { label: "الهدف", key: "goal" },
    { label: "مبلغ التمويل", key: "amount", suffix: " ريال", isNum: true },
    { label: "مدة السداد", key: "duration", suffix: " سنوات" },
    { label: "الراتب الشهري", key: "salary", suffix: " ريال", isNum: true },
    { label: "الدخل الإضافي", key: "extraIncome", suffix: " ريال", isNum: true, zeroLabel: "لا يوجد" },
    { label: "الالتزامات الحالية", key: "obligations", suffix: " ريال", isNum: true, zeroLabel: "لا توجد" },
    { label: "المصروفات الشهرية", key: "expenses", suffix: " ريال", isNum: true },
    { label: "الحالة الأسرية", key: "familyStatus" },
    { label: "المدخرات", key: "savings", suffix: " ريال", isNum: true, zeroLabel: "لا توجد مدخرات" },
    { label: "العمل", key: "work" },
  ];

  const getDisplayValue = (field: typeof summaryFields[0]) => {
    const val = answers[field.key];
    if (!val) return "—";

    const normalized = toAsciiDigits(val).trim();
    const isBareNumber = /^[0-9][0-9,]*$/.test(normalized);

    // Anything that isn't a plain number is already a human label — "لا يوجد",
    // "3 سنوات", "شراء سيارة". Show it verbatim: coercing it gave NaN ("ليس رقمًا"),
    // and appending the suffix gave "3 سنوات سنوات".
    if (!isBareNumber) return val;

    const num = Number(normalized.replace(/,/g, ""));
    if (num === 0 && field.zeroLabel) return field.zeroLabel;
    return num.toLocaleString("en-US") + (field.suffix || "");
  };

  // Welcome screen
  if (!chatStarted) {
    return (
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 overflow-hidden">
        <div className="w-full max-w-lg text-center animate-fade-in-up">
          <div className="w-16 h-16 rounded-full bg-navy flex items-center justify-center mx-auto mb-6 shadow-sm">
            <Logo className="w-11 h-11 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-navy mb-4">
            أهلًا، أنا سراة
          </h1>
          <p className="text-text-secondary text-sm sm:text-lg leading-relaxed mb-2 px-2">
            سأطرح عليك مجموعة أسئلة قصيرة لفهم قرارك التمويلي، ثم أوضح لك كيف قد يؤثر في وضعك المالي خلال السنوات القادمة.
          </p>
          <p className="text-text-secondary text-xs sm:text-sm leading-relaxed mb-8 px-2">
            لن تحتاج إلى إنشاء حساب، ويمكنك مراجعة جميع بياناتك قبل بدء التحليل.
          </p>
          <button
            onClick={handleStart}
            className="bg-orange hover:bg-orange-hover text-white font-semibold px-8 py-3.5 rounded-full text-lg transition-colors min-h-[48px]"
          >
            ابدأ التحليل
          </button>
        </div>
      </div>
    );
  }



  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      // -mt cancels the navbar padding on <main> so the grid/background paints
      // behind the notch and fills the corners beside it; pt puts the content back.
      className="flex-1 min-h-0 flex items-center justify-center w-full relative overflow-hidden bg-[#faf8f5] animate-fade-in -mt-16 md:-mt-28 pb-4 sm:pb-6 pt-[5rem] md:pt-[8rem]"
    >
      {/* Background Grid Pattern (faint static grid) */}
      <div className="absolute -inset-y-96 inset-x-0 z-0 opacity-[0.25] pointer-events-none">
        <GridPattern offsetX={gridOffsetX} offsetY={gridOffsetY} />
      </div>
      
      {/* Background Spotlight Reveal Grid */}
      <motion.div 
        className="absolute -inset-y-96 inset-x-0 z-0 opacity-80 pointer-events-none"
        style={{ maskImage, WebkitMaskImage: maskImage }}
      >
        <GridPattern offsetX={gridOffsetX} offsetY={gridOffsetY} />
      </motion.div>

      {/* Decorative Glow Orbs */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute right-[-10%] top-[-10%] w-[35%] h-[35%] rounded-full bg-orange/15 blur-[120px]" />
        <div className="absolute left-[-10%] bottom-[-15%] w-[35%] h-[35%] rounded-full bg-navy/10 blur-[120px]" />
      </div>

      {reviewMode ? (
        // Same shell as the chat: grey outer frame at the navbar's width, white panel inset inside it.
        <div className="flex w-[92%] max-w-[820px] mt-8 md:mt-12 max-h-[calc(100%-2rem)] md:max-h-[calc(100%-3rem)] relative bg-slate-50/95 border border-border rounded-[32px] p-4 md:p-5 shadow-[0_25px_60px_rgba(8,47,62,0.15)] z-10 animate-fade-in-up mx-auto" dir="rtl">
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
            {summaryFields.map((field) => (
              <div
                key={field.key}
                className="flex items-center justify-between py-2.5 px-3.5 rounded-[20px] bg-warm-bg"
              >
                <span className="text-sm text-text-secondary">{field.label}</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-navy">
                    {getDisplayValue(field)}
                  </span>
                  <button className="text-text-secondary hover:text-orange transition-colors p-1">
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
              className="bg-orange hover:bg-orange-hover text-white font-semibold px-6 py-3.5 rounded-full text-base transition-colors flex-1 min-h-[48px]"
            >
              تحليل قراري
            </button>
            <button
              onClick={() => {
                setReviewMode(false);
                setCurrentQuestion(0);
                setMessages([
                  { type: "bot", text: questions[0].text, questionIndex: 0 },
                ]);
              }}
              className="border border-border text-navy font-medium px-6 py-3.5 rounded-full text-base transition-colors hover:bg-warm-bg min-h-[48px]"
            >
              تعديل الإجابات
            </button>
          </div>
        </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row items-stretch w-[92%] max-w-[1100px] h-[680px] mt-8 md:mt-12 max-h-[calc(100%-2rem)] md:max-h-[calc(100%-3rem)] relative bg-slate-50/95 border border-border rounded-[32px] p-4 md:p-5 gap-4 md:gap-5 shadow-[0_25px_60px_rgba(8,47,62,0.15)] z-10" dir="rtl">
        
        {/* SAMA Sidebar - Right Column */}
        <aside className="w-full md:w-[280px] flex flex-col text-right justify-between shrink-0">
          <div>
            {/* Logo & title */}
            <div className="flex items-center gap-3.5 mb-5 justify-start">
              <img src="/sama.svg" className="w-[130px] h-auto object-contain shrink-0 mix-blend-multiply" alt="SAMA logo" />
              <div className="border-r border-border/80 pr-3.5 py-0.5 text-right">
                <h3 className="font-bold text-xs text-[#082F3E]">ساما (SAMA)</h3>
                <p className="text-[9.5px] text-text-secondary leading-tight mt-0.5">البنك المركزي السعودي</p>
              </div>
            </div>

            {/* Connection status — title sits at the start (right in RTL), badge at the end */}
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
                <span className="inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-600/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  مكتب الربط نشط
                </span>
              </div>

              <p className="text-[11px] text-text-secondary leading-relaxed pt-2.5 border-t border-border/60">
                تم استيراد معلوماتك المالية رسمياً وقراءتها بنجاح عبر الربط المباشر الموحد (ساما).
              </p>
            </div>

            {/* Connected Data Details list */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">البيانات المستوردة:</p>
              
              <div className="space-y-1.5">
                {[
                  { label: "الراتب الأساسي", value: "12,000 ر.س" },
                  { label: "الالتزامات والأقساط", value: "1,000 ر.س" },
                  { label: "قطاع العمل", value: "حكومي" },
                  { label: "مدة الخدمة", value: "سنتان" },
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 p-2.5 px-4 rounded-[20px] text-xs bg-white/50 border border-border/40 text-navy">
                    <span className="text-text-secondary truncate">{item.label}</span>
                    <span className="font-semibold shrink-0" style={{ fontVariantNumeric: "tabular-nums" }}>
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 bg-emerald-500/10 border border-emerald-500/10 rounded-[20px] p-2.5 px-3.5 flex items-center gap-2 justify-end">
            <span className="text-[10.5px] text-emerald-800 font-bold">تم اختصار 3 أسئلة مالية</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        </aside>

        {/* Chat Window - Left Side (nested inside SAMA container) */}
        <div className="flex-1 flex flex-col min-w-0 bg-white rounded-[24px] border border-border/85 shadow-[0_15px_40px_rgba(8,47,62,0.08)] overflow-hidden">
          {/* Header */}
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
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  مباشر الآن
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className="text-xs text-text-secondary font-medium">
              السؤال {currentQuestion + 1} من {totalQuestions}
            </span>
            <div className="w-24 h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-navy rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-warm-bg/20">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.type === "user" ? "justify-start" : "justify-end"} animate-fade-in-up`}
            >
              {msg.type === "bot" ? (
                <div className="flex items-start gap-3 max-w-[85%]">
                  <div className="bg-white border border-border rounded-3xl px-5 py-4 shadow-sm text-right">
                    <p className="text-navy leading-relaxed text-sm">{msg.text}</p>
                    {msg.questionIndex !== undefined && (
                      <>
                        {activeQuestions[msg.questionIndex]?.helpText && (
                          <p className="text-xs text-text-secondary mt-2 leading-relaxed">
                            {activeQuestions[msg.questionIndex].helpText}
                          </p>
                        )}
                        {activeQuestions[msg.questionIndex]?.examples && (
                          <p className="text-xs text-text-secondary mt-2 bg-warm-bg/50 px-3 py-2 rounded-[20px] border border-border/40 font-medium">
                            {activeQuestions[msg.questionIndex].examples}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="w-8 h-8 rounded-full bg-navy flex-shrink-0 flex items-center justify-center mt-1">
                    <Logo className="w-5 h-5 text-white" />
                  </div>
                </div>
              ) : (
                <div className="bg-navy text-white rounded-3xl px-5 py-3 max-w-[75%] text-sm shadow-sm text-right">
                  <p>{msg.text}</p>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input & suggestions area */}
        {currentQ && (
          <div className="bg-white border-t border-border/60 p-4 shrink-0 text-right">
            {/* Why needed */}
            {currentQ.whyNeeded && (
              <div className="mb-3 px-1">
                <button
                  onClick={() => setWhyOpen(!whyOpen)}
                  className="text-xs text-purple font-medium hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  لماذا نحتاج هذه المعلومة؟
                </button>
                {whyOpen && (
                  <p className="text-xs text-text-secondary mt-1.5 bg-purple-light/60 border border-purple/10 rounded-[20px] px-4 py-2.5 leading-relaxed">
                    {currentQ.whyNeeded}
                  </p>
                )}
              </div>
            )}

            {/* Sub-questions (for work question) */}
            {currentQ.subQuestions ? (
              <div className="space-y-4">
                {currentQ.subQuestions.map((sq) => {
                  const isSector = sq.id === "sector";
                  const isServiceYears = sq.id === "serviceYears";
                  return (
                    <div key={sq.id} className="flex flex-col">
                      <p className="text-xs font-semibold text-navy mb-2">{sq.label}</p>
                      <div className="flex flex-wrap gap-2">
                        {sq.options.map((opt) => {
                          const isOptDisabled = isSector && opt.value !== "حكومي";
                          const isSelected = subAnswers[sq.id] === opt.value;
                          return (
                            <button
                              key={opt.value}
                              disabled={isOptDisabled}
                              onClick={() => handleSubAnswer(sq.id, opt.value)}
                              className={`px-4 py-2.5 rounded-full text-xs font-semibold transition-all duration-150 min-h-[40px] ${
                                isOptDisabled
                                  ? "bg-neutral-100 border border-neutral-200 text-neutral-400 opacity-50 cursor-not-allowed pointer-events-none"
                                  : isSelected
                                  ? "bg-navy text-white shadow-sm cursor-pointer"
                                  : "bg-warm-bg border border-border/80 text-navy hover:border-navy/30 cursor-pointer"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      
                      {isServiceYears && (
                        <input
                          type="text"
                          placeholder="أو اكتب مدة الخدمة هنا..."
                          value={
                            subAnswers["serviceYears"] &&
                            !["سنتان", "أقل من 5 سنوات", "أقل من 10 سنوات", "أقل من 15 سنة"].includes(subAnswers["serviceYears"])
                              ? subAnswers["serviceYears"]
                              : ""
                          }
                          onChange={(e) => handleSubAnswer("serviceYears", e.target.value)}
                          className="mt-3 w-full max-w-[280px] bg-warm-bg border border-border/80 rounded-full px-4 py-2.5 text-xs font-semibold text-navy placeholder:text-text-secondary/50 focus:outline-none focus:bg-white focus:border-navy/30 text-right transition-all"
                        />
                      )}
                    </div>
                  );
                })}
                <button
                  onClick={() => handleSend()}
                  disabled={currentQ.subQuestions.some((sq) => !subAnswers[sq.id])}
                  className="w-full sm:w-auto bg-orange hover:bg-orange-hover disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-full text-sm transition-colors min-h-[44px] cursor-pointer"
                >
                  إرسال
                </button>
              </div>
            ) : (
              <>
                {/* Suggested answers */}
                {currentQ.options && currentQ.options.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2 mb-3 timeline-scroll" dir="rtl">
                    {currentQ.options.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => handleOptionClick(opt.value, opt.label)}
                        className="flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold bg-warm-bg border border-border/80 text-navy hover:border-navy/40 transition-colors min-h-[38px] whitespace-nowrap cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Text input + send */}
                <div className="flex gap-2 items-center">
                  <button
                    onClick={() => handleSend()}
                    disabled={!inputValue.trim()}
                    className="bg-orange hover:bg-orange-hover disabled:opacity-40 disabled:cursor-not-allowed text-white p-3.5 rounded-full transition-colors min-h-[52px] min-w-[52px] flex items-center justify-center cursor-pointer active:scale-95 shrink-0 shadow-sm"
                  >
                    {/* Mirrored, not rotated: in RTL the plane flies toward the start edge. */}
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="-scale-x-100" aria-hidden="true">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                    <span className="sr-only">إرسال</span>
                  </button>
                  <div className="relative flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputValue}
                      onChange={(e) => {
                        if (currentQ.isNumericInput) {
                          setInputValue(formatNumber(e.target.value));
                        } else {
                          setInputValue(e.target.value);
                        }
                      }}
                      onKeyDown={(e) => e.key === "Enter" && handleSend()}
                      placeholder="اكتب إجابتك هنا..."
                      className="w-full bg-warm-bg border border-border/80 rounded-full ps-16 pe-6 py-4 text-base text-navy font-semibold placeholder:text-text-secondary/50 focus:outline-none focus:bg-white focus:border-navy/30 focus:ring-2 focus:ring-navy/5 min-h-[52px] text-right transition-all"
                    />
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`absolute start-3 top-1/2 -translate-y-1/2 p-2 rounded-full transition-all duration-200 cursor-pointer ${
                        isListening
                          ? "bg-red-500 text-white animate-pulse"
                          : "text-text-secondary hover:text-navy hover:bg-warm-bg/80"
                      }`}
                      title={isListening ? "جاري الاستماع... اضغط للإيقاف" : "تحدث بالإملاء الصوتي"}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                        <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
                        <line x1="12" y1="19" x2="12" y2="22" />
                      </svg>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
      </div>
      )}
    </div>
  );
}

