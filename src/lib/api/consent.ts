import type { ConsentState } from "@shared/types";

/**
 * Persist the user's PDPL consent.
 *
 * TODO(backend): replace this stub with the real call once the API exists:
 *
 *   const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/consent`, {
 *     method: "POST",
 *     headers: { "Content-Type": "application/json" },
 *     credentials: "include",              // session cookie identifies the user
 *     body: JSON.stringify(consent),       // ConsentState — the contract shape
 *   });
 *   if (!res.ok) throw new Error("consent_failed");
 *
 * Until then this resolves immediately so the flow is walkable end to end.
 * The consent is already stored client-side in useConsentStore, so nothing is
 * lost when the real route is wired in — only this function body changes.
 */
export async function submitConsent(consent: ConsentState): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.info("[consent] POST /consent (mocked)", consent);
  }
}
