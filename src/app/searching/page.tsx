import type { Metadata } from "next";
import SearchingScreen from "@/features/searching/SearchingScreen";

export const metadata: Metadata = {
  title: "جارٍ التحليل | سُراة",
  description: "نسحب بياناتك من الجهات المخوّلة ونجهّز تحليلك.",
};

export default function SearchingPage() {
  return (
    <main className="flex-1 flex flex-col bg-warm-bg">
      <SearchingScreen />
    </main>
  );
}
