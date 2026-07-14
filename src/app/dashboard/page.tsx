import type { Metadata } from "next";
import AppNav from "@/components/AppNav";
import DashboardScreen from "@/features/dashboard/DashboardScreen";

export const metadata: Metadata = {
  title: "لوحتك المالية | سُراة",
  description: "مؤشر صحتك المالية، طلبات التمويل، وتحليلاتك السابقة.",
};

export default function DashboardPage() {
  return (
    <>
      <AppNav />
      <main className="flex-1 flex flex-col bg-warm-bg">
        <DashboardScreen />
      </main>
    </>
  );
}
