"use client";

import type { AssistantAskRequest, AssistantAskResponse } from "@shared/types";
import { request } from "./client";

/**
 * The context-aware voice assistant on the analysis + offers screens.
 *
 * Everything happens on the backend: the browser sends the spoken question (base64 audio) OR the
 * typed question, plus the on-screen context, and gets back the answer as text AND speech. No STT,
 * TTS, or LLM key ever touches the browser — this is a thin call to /assistant/ask.
 */
export function askAssistant(
  body: AssistantAskRequest,
  signal?: AbortSignal,
): Promise<AssistantAskResponse> {
  return request<AssistantAskResponse>("/assistant/ask", {
    method: "POST",
    body,
    auth: true,
    signal,
  });
}
