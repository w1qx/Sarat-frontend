"use client";

import "../tamweel.css";
import { useAppStore } from "@/store/useAppStore";
import Navbar from "@/components/Navbar";
import ConversationPage from "@/components/ConversationPage";
import AnalysisPage from "@/components/AnalysisPage";
import OffersPage from "@/components/OffersPage";
import AnalyzingOverlay from "@/components/AnalyzingOverlay";
import { OpticalBezel } from "@/components/ui/optical-bezel";

export default function AdvisorPage() {
  const { currentStep, isAnalyzing } = useAppStore();

  return (
    <div className="tamweel-theme min-h-screen relative flex flex-col overflow-x-hidden !bg-[#faf8f5]">
      <OpticalBezel />
      <Navbar />
      <main className="flex-1 flex flex-col pt-14 sm:pt-16">
        {isAnalyzing ? (
          <AnalyzingOverlay />
        ) : currentStep === 1 ? (
          <ConversationPage />
        ) : currentStep === 2 ? (
          <AnalysisPage />
        ) : (
          <OffersPage />
        )}
      </main>
    </div>
  );
}
