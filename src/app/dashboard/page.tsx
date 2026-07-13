import type { Metadata } from "next";
import DashboardScreen from "@/features/dashboard/DashboardScreen";

export const metadata: Metadata = {
  title: "لوحتك المالية | سُراة",
  description: "مؤشر صحتك المالية، طلبات التمويل، وتحليلاتك السابقة.",
};

export default function DashboardPage() {
  return (
    <main className="flex-1 flex flex-col bg-warm-bg">
      <DashboardScreen />
    </main>
  );
}
