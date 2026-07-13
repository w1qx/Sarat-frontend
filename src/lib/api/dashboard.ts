import type { DashboardData } from "@shared/types";

/**
 * Loads the dashboard payload.
 *
 * TODO(backend): replace the mock with the real call once the route exists:
 *
 *   const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/dashboard`, {
 *     credentials: "include",
 *     signal,
 *   });
 *   if (!res.ok) throw new Error("dashboard_failed");
 *   return (await res.json()) as DashboardData;
 *
 * The UI only ever reads `DashboardData` from the shared contract, so swapping
 * this body is the whole migration — no component changes.
 */

/** Fixed ISO strings, not Date.now(): keeps SSR and client markup identical. */
const MOCK: DashboardData = {
  indicator: {
    score: 74,
    tier: "safe",
    currentDbr: 0.246,
    message:
      "وضعك المالي مستقر. نسبة الالتزامات أقل من الحد الآمن، ولديك هامش يكفي للطوارئ والادخار.",
    updatedAt: "2026-07-11T09:20:00.000Z",
  },
  applications: [
    {
      id: "app-1",
      userId: "user-1",
      analysisId: "an-1",
      bankName: "بنك أفق",
      financingAmount: 150000,
      termYears: 5,
      monthlyInstallment: 2850,
      status: "approved",
      submittedAt: "2026-06-28T10:05:00.000Z",
      respondedAt: "2026-07-02T12:40:00.000Z",
    },
    {
      id: "app-2",
      userId: "user-1",
      analysisId: "an-1",
      bankName: "مصرف رُشد",
      financingAmount: 150000,
      termYears: 4,
      monthlyInstallment: 3250,
      status: "pending",
      submittedAt: "2026-07-09T08:15:00.000Z",
      respondedAt: null,
    },
    {
      id: "app-3",
      userId: "user-1",
      analysisId: "an-2",
      bankName: "بنك روافد",
      financingAmount: 120000,
      termYears: 6,
      monthlyInstallment: 2600,
      status: "rejected",
      submittedAt: "2026-05-14T11:00:00.000Z",
      respondedAt: "2026-05-19T09:30:00.000Z",
    },
  ],
  pastAnalyses: [
    {
      id: "an-1",
      goal: "wedding",
      financingAmount: 150000,
      termYears: 5,
      overallRisk: "caution",
      createdAt: "2026-06-27T14:10:00.000Z",
    },
    {
      id: "an-2",
      goal: "car",
      financingAmount: 120000,
      termYears: 6,
      overallRisk: "safe",
      createdAt: "2026-05-10T16:45:00.000Z",
    },
    {
      id: "an-3",
      goal: "home",
      financingAmount: 400000,
      termYears: 10,
      overallRisk: "high",
      createdAt: "2026-03-02T09:05:00.000Z",
    },
  ],
};

export async function getDashboard(signal?: AbortSignal): Promise<DashboardData> {
  return new Promise<DashboardData>((resolve, reject) => {
    const timer = setTimeout(() => resolve(MOCK), 700);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("aborted", "AbortError"));
    });
  });
}
