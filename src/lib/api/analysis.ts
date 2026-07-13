/**
 * Kicks off the data-retrieval + analysis run behind the /searching screen.
 *
 * The screen awaits this promise and only navigates once it resolves, so the
 * swap to a real request is a body change here — no change to the UI:
 *
 * TODO(backend): replace the mock with the real call:
 *
 *   const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/analysis`, {
 *     method: "POST",
 *     credentials: "include",
 *   });
 *   if (!res.ok) throw new Error("analysis_failed");
 *   return (await res.json()) as AnalysisResult;   // from shared/types.ts
 *
 * The UI also enforces a minimum on-screen time (MIN_VISIBLE_MS in the screen),
 * so a fast backend response will not make the transition flash by.
 */

/** How long the mock pretends the pipeline takes. */
const MOCK_DURATION_MS = 3500;

export interface AnalysisRunResult {
  ok: boolean;
}

export async function runAnalysis(signal?: AbortSignal): Promise<AnalysisRunResult> {
  return new Promise<AnalysisRunResult>((resolve, reject) => {
    const timer = setTimeout(() => resolve({ ok: true }), MOCK_DURATION_MS);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("aborted", "AbortError"));
    });
  });
}
