import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Logo } from './logo';
import { Input } from './input';

// --- ICONS ---

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 48 48">
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s12-5.373 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-2.641-.21-5.236-.611-7.743z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.026 44 30.038 44 24c0-2.641-.21-5.236-.611-7.743z" />
  </svg>
);

const AppleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.52-3.23 0-1.44.62-2.2.44-3.06-.4C3.79 16.18 4.36 9.95 8.81 9.7c1.27.06 2.15.72 2.91.76.97-.2 1.89-.89 2.94-.81 1.25.1 2.19.59 2.81 1.52-2.56 1.54-1.95 4.92.59 5.87-.48 1.26-.7 1.83-1.35 2.95l-.66.29zM12.03 9.64c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
);

// --- COMPONENT ---

export const LoginPage = ({
  title = "تسجيل الدخول",
  description = "سجّل دخولك وتابع رحلتك المالية معنا",
  heroImageSrc,
  onLogin,
  onGoogleLogin,
  onAppleLogin,
  onResetPassword,
  onCreateAccount,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-4 md:p-8"
      dir="rtl"
      style={{
        background: 'linear-gradient(145deg, #EDE7E0 0%, #E8DDD5 50%, #DDD3C9 100%)',
        fontFamily: "'IBM Plex Arabic', sans-serif",
      }}
    >
      {/* Outer rounded card - responsive width and height */}
      <div className="w-full max-w-[1280px] min-h-[85vh] flex flex-col md:flex-row bg-white overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.08)]" style={{ borderRadius: '2.5rem' }}>

        {/* ===== FORM PANEL ===== */}
        <section
          className="flex-1 flex flex-col items-center justify-center py-10 px-6 md:px-12 lg:px-16 relative"
          style={{
            background: 'linear-gradient(180deg, #F5EFEB 0%, #EDE7E0 100%)',
            fontFamily: "'IBM Plex Arabic', sans-serif",
          }}
        >
          {/* Back Button */}
          <a
            href="/"
            className="absolute top-8 right-8 p-3 rounded-full bg-white/50 hover:bg-white shadow-sm transition-all duration-300 group z-10"
            aria-label="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5 text-[#111] group-hover:translate-x-0.5 transition-transform" />
          </a>
          {/* Everything in one centered block */}
          <div className="w-full max-w-[380px]">

            {/* Brand Logo */}
            <div className="animate-element animate-delay-100 flex justify-center mb-10">
              <Logo className="w-32 h-auto text-[#111]" />
            </div>

            {/* Heading */}
            <div className="text-center" style={{ marginBottom: '60px' }}>
              <h1
                className="animate-element animate-delay-100 text-3xl md:text-[2.5rem] font-bold tracking-tight leading-tight"
                style={{ 
                  fontFamily: "'IBM Plex Arabic', sans-serif", 
                  color: '#111',
                  marginBottom: '20px'
                }}
              >
                {title}
              </h1>
              <p
                className="animate-element animate-delay-200 text-sm leading-relaxed"
                style={{ color: '#888', fontFamily: "'IBM Plex Arabic', sans-serif" }}
              >
                {description}
              </p>
            </div>

            {/* Form fields — using flex gap for proper spacing */}
            <form className="flex flex-col gap-6 mb-8" onSubmit={onLogin}>

              {/* Email */}
              <div className="animate-element animate-delay-300">
                <label
                  className="text-sm font-semibold block"
                  style={{ 
                    color: '#666', 
                    fontFamily: "'IBM Plex Arabic', sans-serif",
                    paddingRight: '32px',
                    marginBottom: '16px'
                  }}
                >
                  البريد الإلكتروني
                </label>
                <Input
                  name="email"
                  type="email"
                  placeholder="أدخل بريدك الإلكتروني"
                  className="h-[60px] pl-6 text-base border-none shadow-sm focus-visible:ring-2 focus-visible:ring-[#F1B497]/80"
                  style={{
                    background: '#FFFFFF',
                    color: '#111',
                    borderRadius: '99px',
                    paddingRight: '48px'
                  }}
                />
              </div>

              {/* Password */}
              <div className="animate-element animate-delay-400">
                <label
                  className="text-sm font-semibold block"
                  style={{ 
                    color: '#666', 
                    fontFamily: "'IBM Plex Arabic', sans-serif",
                    paddingRight: '32px',
                    marginBottom: '16px'
                  }}
                >
                  كلمة المرور
                </label>
                <div className="relative">
                  <Input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="أدخل كلمة المرور"
                    className="h-[60px] pl-16 text-base border-none shadow-sm focus-visible:ring-2 focus-visible:ring-[#F1B497]/80"
                    style={{
                      background: '#FFFFFF',
                      color: '#111',
                      borderRadius: '99px',
                      paddingRight: '48px'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 end-5 flex items-center hover:opacity-75 transition-opacity"
                  >
                    {showPassword
                      ? <EyeOff className="w-5 h-5 text-gray-400" />
                      : <Eye className="w-5 h-5 text-gray-400" />
                    }
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                className="animate-element animate-delay-500 w-full h-[60px] mt-2 text-lg font-bold transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98] cursor-pointer"
                style={{
                  background: '#111',
                  color: '#F5EFEB',
                  borderRadius: '99px',
                  fontFamily: "'IBM Plex Arabic', sans-serif",
                }}
              >
                تسجيل الدخول
              </button>
            </form>

            {/* Divider */}
            <div 
              className="animate-element animate-delay-600 flex items-center gap-10" 
              style={{ marginTop: '48px', marginBottom: '32px' }}
              id="refined-spacing-divider"
            >
              <span className="flex-1 h-[1.5px]" style={{ background: 'rgba(0,0,0,0.1)' }} />
              <span
                className="text-sm whitespace-nowrap font-medium"
                style={{ color: '#888', fontFamily: "'IBM Plex Arabic', sans-serif" }}
              >
                أو المتابعة باستخدام
              </span>
              <span className="flex-1 h-[1.5px]" style={{ background: 'rgba(0,0,0,0.1)' }} />
            </div>

            {/* Social buttons — side by side */}
            <div className="animate-element animate-delay-700 flex gap-4 mb-8">
              <button
                type="button"
                onClick={onAppleLogin}
                className="flex-1 flex items-center justify-center gap-1.5 h-[56px] text-sm font-semibold transition-all duration-300 hover:scale-[1.02] hover:shadow-md active:scale-[0.98] cursor-pointer"
                style={{ background: '#FFFFFF', color: '#111', borderRadius: '99px' }}
              >
                <AppleIcon />
                Apple
              </button>
              <button
                type="button"
                onClick={onGoogleLogin}
                className="flex-1 flex items-center justify-center gap-1.5 h-[56px] text-sm font-semibold transition-all duration-300 hover:scale-[1.02] hover:shadow-md active:scale-[0.98] cursor-pointer"
                style={{ background: '#FFFFFF', color: '#111', borderRadius: '99px' }}
              >
                <GoogleIcon />
                Google
              </button>
            </div>

            {/* Footer row — aligned with buttons */}
            <div
              className="animate-element animate-delay-800 flex gap-4 text-[13px]"
              style={{ 
                color: '#777', 
                fontFamily: "'IBM Plex Arabic', sans-serif",
                marginTop: '32px' 
              }}
            >
              <div className="flex-1 text-center">
                <p>
                  مستخدم جديد؟{' '}
                  <a
                    href="#"
                    onClick={(e) => { e.preventDefault(); onCreateAccount?.(); }}
                    className="font-bold underline transition-colors"
                    style={{ color: '#111' }}
                  >
                    إنشاء حساب
                  </a>
                </p>
              </div>
              <div className="flex-1 text-center">
                <a
                  href="#"
                  onClick={(e) => { e.preventDefault(); onResetPassword?.(); }}
                  className="font-medium underline transition-colors hover:text-[#111]"
                >
                  نسيت كلمة المرور؟
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ===== HERO VIDEO PANEL ===== */}
        <section className="hidden md:block flex-1 relative overflow-hidden bg-white">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src="/musr_web.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent pointer-events-none" />
        </section>
      </div>
    </div>
  );
};
