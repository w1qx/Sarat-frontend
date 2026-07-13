"use client";

import "../tamweel.css";
import { LoginPage } from "@/components/ui/login.jsx";
import { signInWithGoogle } from "@/lib/firebase";
import { toast } from "@/lib/toast";
import { useRouter } from "next/navigation";
import { OpticalBezel } from "@/components/ui/optical-bezel";

import { useState } from "react";

export default function LoginRoute() {
  const router = useRouter();
  const [hideBezel, setHideBezel] = useState(false);

  const handleLoginSuccess = () => {
    router.push("/advisor");
  };

  return (
    <div dir="rtl" lang="ar" className="tamweel-theme min-h-screen relative">
      {!hideBezel && <OpticalBezel />}
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onNafathModalToggle={setHideBezel}
      />
    </div>
  );
}
