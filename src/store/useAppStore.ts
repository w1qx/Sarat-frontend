"use client";

import { create } from "zustand";
import type { BankApplication, DataSource, ExtractedOffer, UserFinancialData } from "@shared/types";
import type { AnalysisRun } from "@/lib/api/analysis";

/**
 * Financing requests the user submitted from the offers page. The backend has no submission
 * table yet (GET /dashboard returns an empty `applications` list — see DashboardService), so
 * they are kept client-side and mirrored to localStorage: this survives the offers → dashboard
 * navigation AND a page reload. TODO(backend): POST them to a real endpoint and read them back.
 */
const APPLICATIONS_KEY = "suraa_applications";

function loadApplications(): BankApplication[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(APPLICATIONS_KEY);
    return raw ? (JSON.parse(raw) as BankApplication[]) : [];
  } catch {
    return [];
  }
}

function saveApplications(list: BankApplication[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(list));
  } catch {
    /* storage full / disabled — the in-memory copy still works for this session. */
  }
}

/**
 * How the user chose to hand over their financial data at the chat gateway:
 *  - "nafath" — identity verified via نفاذ, figures pulled live from GOSI/SIMAH (links ON).
 *  - "upload" — a SIMAH-report PDF was uploaded; every live link (SAMA/SIMAH/GOSI) is OFF
 *    for this run and the figures carry the "من الملف المرفق" provenance instead.
 */
export type DataMethod = "nafath" | "upload";

/**
 * The advisor flow's state.
 *
 * `answers` is now the CONTRACT type, keyed by the same field names the backend's questions
 * come back with (`goal`, `financingAmount`, …) and holding typed values — not the old
 * `Record<string, string>` of Arabic labels that had to be re-parsed before it could be sent.
 *
 * `analysis` is the server's answer, held verbatim. Every number the analysis and offers pages
 * render is read out of here; neither page computes anything of its own.
 */
interface AppState {
  currentStep: 1 | 2 | 3;
  currentQuestion: number;
  answers: Partial<UserFinancialData>;
  analysis: AnalysisRun | null;
  selectedOffer: string | null;
  isAnalyzing: boolean;
  chatStarted: boolean;
  reviewMode: boolean;
  sortBy: string;
  /** null until the user picks a gateway path; drives the SAMA/SIMAH/GOSI link indicators. */
  dataMethod: DataMethod | null;
  /** Source of each auto-filled field (gosi/simah/file), so every screen badges it the same. */
  pulledProvenance: Partial<Record<keyof UserFinancialData, DataSource>>;

  /**
   * The "do you have a bank offer to analyse?" gate, asked right after the goal.
   * null = not asked yet · true = yes (collect the offer at the end) · false = no (skip it).
   */
  hasBankOffer: boolean | null;
  /** The user's own bank offer (uploaded or typed), once provided. Drives the comparison. */
  offer: ExtractedOffer | null;
  /**
   * Launched from the dashboard's "تحليل عرض من أحد البنوك" — presets the gate to yes and
   * skips asking it, so the flow goes straight to gathering info then the offer step.
   */
  offerMode: boolean;
  /** The analysis re-run at the offer's real rate — compared against the indicative one. */
  offerAnalysis: AnalysisRun | null;
  /**
   * Bumped by `resetAll`. The advisor keys the conversation on it, so "بدء تحليل جديد" remounts
   * the chat and drops its local message list — the store alone can't clear that.
   */
  runId: number;

  /** Financing requests the user has submitted — shown on the dashboard. Survives resetAll. */
  applications: BankApplication[];

  setStep: (step: 1 | 2 | 3) => void;
  setCurrentQuestion: (q: number) => void;
  setAnswer: <K extends keyof UserFinancialData>(field: K, value: UserFinancialData[K]) => void;
  setAnalysis: (analysis: AnalysisRun | null) => void;
  setSelectedOffer: (id: string | null) => void;
  setIsAnalyzing: (v: boolean) => void;
  setChatStarted: (v: boolean) => void;
  setReviewMode: (v: boolean) => void;
  setSortBy: (v: string) => void;
  setDataMethod: (m: DataMethod | null) => void;
  /** Merges (does not replace) so a later pull never erases an earlier field's source. */
  mergePulledProvenance: (p: Partial<Record<keyof UserFinancialData, DataSource>>) => void;
  setHasBankOffer: (v: boolean | null) => void;
  setOffer: (offer: ExtractedOffer | null) => void;
  setOfferMode: (v: boolean) => void;
  setOfferAnalysis: (a: AnalysisRun | null) => void;
  /** Records a submitted financing request (most recent first) and persists it. */
  addApplication: (application: BankApplication) => void;
  resetAll: () => void;
}

const INITIAL = {
  currentStep: 1 as const,
  currentQuestion: 0,
  answers: {} as Partial<UserFinancialData>,
  analysis: null,
  selectedOffer: null,
  isAnalyzing: false,
  chatStarted: false,
  reviewMode: false,
  sortBy: "compatibility",
  dataMethod: null as DataMethod | null,
  pulledProvenance: {} as Partial<Record<keyof UserFinancialData, DataSource>>,
  hasBankOffer: null as boolean | null,
  offer: null as ExtractedOffer | null,
  offerMode: false,
  offerAnalysis: null as AnalysisRun | null,
  runId: 0,
};

export const useAppStore = create<AppState>((set) => ({
  ...INITIAL,
  // NOT part of INITIAL: submitted applications are history and must outlive "بدء تحليل جديد"
  // (resetAll spreads INITIAL, and zustand merges — a key absent from INITIAL is left untouched).
  applications: loadApplications(),

  setStep: (step) => set({ currentStep: step }),
  setCurrentQuestion: (q) => set({ currentQuestion: q }),
  setAnswer: (field, value) => set((state) => ({ answers: { ...state.answers, [field]: value } })),
  setAnalysis: (analysis) => set({ analysis }),
  setSelectedOffer: (id) => set({ selectedOffer: id }),
  setIsAnalyzing: (v) => set({ isAnalyzing: v }),
  setChatStarted: (v) => set({ chatStarted: v }),
  setReviewMode: (v) => set({ reviewMode: v }),
  setSortBy: (v) => set({ sortBy: v }),
  setDataMethod: (m) => set({ dataMethod: m }),
  mergePulledProvenance: (p) =>
    set((state) => ({ pulledProvenance: { ...state.pulledProvenance, ...p } })),
  setHasBankOffer: (v) => set({ hasBankOffer: v }),
  setOffer: (offer) => set({ offer }),
  setOfferMode: (v) => set({ offerMode: v }),
  setOfferAnalysis: (a) => set({ offerAnalysis: a }),
  addApplication: (application) =>
    set((state) => {
      const applications = [application, ...state.applications];
      saveApplications(applications);
      return { applications };
    }),
  resetAll: () => set((state) => ({ ...INITIAL, runId: state.runId + 1 })),
}));

/** The 11 fields the backend requires before an analysis can run. */
export const REQUIRED_FIELDS: (keyof UserFinancialData)[] = [
  "goal",
  "financingAmount",
  "termYears",
  "grossSalary",
  "additionalIncome",
  "existingCommitments",
  "monthlyExpenses",
  "familyStatus",
  "savings",
  "employmentSector",
  "tenureYears",
];

/** Narrows the partial answers to the full contract type, or null if anything is missing. */
export function completeInput(answers: Partial<UserFinancialData>): UserFinancialData | null {
  const missing = REQUIRED_FIELDS.some((f) => answers[f] === undefined || answers[f] === null);
  return missing ? null : (answers as UserFinancialData);
}
