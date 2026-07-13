import type { Metadata } from "next";
import ConsentForm from "@/features/consent/ConsentForm";

export const metadata: Metadata = {
  title: "الموافقة | سُراة",
  description: "موافقتك على الشروط وسحب البيانات المالية قبل بدء التحليل.",
};

export default function ConsentPage() {
  return (
    <main className="flex-1 flex flex-col bg-warm-bg">
      <ConsentForm />
    </main>
  );
}
