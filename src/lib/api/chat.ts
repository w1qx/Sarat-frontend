"use client";

import type { UserFinancialData } from "@shared/types";
import { request } from "./client";

/**
 * The questions the advisor asks are OWNED BY THE BACKEND — field name, Arabic wording and
 * quick replies all come from `/chat/questions`. The frontend no longer keeps its own list.
 */
export interface QuickReply {
  value: string;
  ar: string;
  en: string;
}

export interface ScopedQuestion {
  field: keyof UserFinancialData;
  ar: string;
  en: string;
  quickReplies?: QuickReply[];
}

export function getQuestions(signal?: AbortSignal): Promise<ScopedQuestion[]> {
  return request<{ questions: ScopedQuestion[] }>("/chat/questions", { signal }).then(
    (r) => r.questions,
  );
}
