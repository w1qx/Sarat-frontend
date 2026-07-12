"use client";

import "../tamweel.css";
import { RegisterPage } from "@/components/ui/register.jsx";
import { signInWithGoogle } from "@/lib/firebase";
import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { OpticalBezel } from "@/components/ui/optical-bezel";

export default function RegisterRoute() {
  const router = useRouter();

  const handleRegister = (data: any) => {
    console.log("Registration data:", data);
    toast.success("شكراً لانضمامك", "تم استلام طلب إنشاء الحساب بنجاح.");
  };

  const handleGoogleRegister = async () => {
    try {
      const user = await signInWithGoogle();
      toast.success("تم التسجيل عبر Google", `مرحباً بك، ${user.displayName}`);
      setTimeout(() => { router.push("/"); }, 1500);
    } catch (error) {
      toast.error("فشل التسجيل", "يرجى المحاولة لاحقاً.");
    }
  };

  const handleAppleRegister = () => {
    toast.info("التسجيل عبر Apple", "هذه الخدمة قيد التطوير حالياً.");
  };

  const handleLoginClick = () => {
    router.push("/login");
  };

  return (
    <div dir="rtl" lang="ar" className="tamweel-theme min-h-screen relative">
      <OpticalBezel />
      <RegisterPage
        onRegister={handleRegister}
        onGoogleRegister={handleGoogleRegister}
        onAppleRegister={handleAppleRegister}
        onLoginClick={handleLoginClick}
      />
    </div>
  );
}
