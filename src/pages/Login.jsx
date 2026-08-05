import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/api/apiClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Loader2, ArrowRight, ArrowLeft, Eye, EyeOff, LogIn, UserPlus } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { toast } from "@/components/ui/use-toast";
import ZeypointLogo from "@/components/zeypoint/ZeypointLogo";
import { useIsMobile } from "@/hooks/use-mobile";

const ROYAL = "#0056D2";
const NAVY = "#1A1D23";
const GREY = "#4A4A4A";
const LINE = "#E0E0E0";

export default function Login() {
  const navigate = useNavigate();
  const initialMode = (() => {
    const p = new URLSearchParams(window.location.search);
    const m = p.get('mode');
    return m === 'login' || m === 'signup' ? m : 'welcome';
  })();
  const [mode, setMode] = useState(initialMode);
  const isMobile = useIsMobile();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [phone, setPhone] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showSignupPwd, setShowSignupPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.loginViaEmailPassword(email, password);
      let dest = "/app";
      try {
        const me = await api.auth.me();
        if (me?.role === "admin") dest = "/admin";
        else {
          const profiles = await api.entities.CaregiverProfile.filter({ user_id: me.id });
          if (!profiles || profiles.length === 0) dest = "/onboarding";
        }
      } catch {}
      window.location.href = dest;
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    if (signupPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await api.auth.register({ email: signupEmail, password: signupPassword });
      setMode("otp");
      setError("");
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await api.auth.verifyOtp({ email: signupEmail, otpCode });
      if (result?.access_token) api.auth.setToken(result.access_token);
      if (phone) { try { await api.auth.updateMe({ phone }); } catch {} }
      const refParams = new URLSearchParams(window.location.search);
      const refId = refParams.get('ref');
      if (refId) {
        try { await api.entities.Referral.create({ referrer_id: refId, referred_email: signupEmail, status: 'joined' }); } catch {}
      }
      let dest = "/onboarding";
      try {
        const me = await api.auth.me();
        if (me?.role === "admin") dest = "/admin";
        else {
          const profiles = await api.entities.CaregiverProfile.filter({ user_id: me.id });
          if (profiles && profiles.length > 0) dest = "/app";
        }
      } catch {}
      window.location.href = dest;
    } catch (err) {
      setError(err.message || "Invalid verification code");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === "otp" && otpCode.length === 6 && !loading) handleVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpCode, mode]);

  const handleResend = async () => {
    setError("");
    try {
      await api.auth.resendOtp(signupEmail);
      toast({ title: "Code sent", description: "Check your email for the new code." });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    }
  };

  const fieldCls = "pl-10 h-11 bg-white border border-[#E0E0E0] text-[#1A1D23] rounded-xl focus:border-[#0056D2] focus:ring-0";
  const labelCls = "text-[10px] font-semibold tracking-wider text-[#4A4A4A]";
  const btnPrimary = "w-full h-11 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-transform active:scale-[0.98]";
  const btnOutline = "w-full h-11 rounded-xl font-bold text-[#0056D2] text-sm flex items-center justify-center gap-2 border border-[#0056D2] bg-white disabled:opacity-60 transition-transform active:scale-[0.98]";

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Left — brand panel (desktop) */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center bg-gradient-to-br from-[#0040A8] via-[#0056D2] to-[#4FC3F7]">
        <div className="text-center text-white px-10">
          <p className="text-4xl font-extrabold tracking-tight">ZEYPOINT</p>
          <p className="mt-3 text-sm tracking-[0.18em] font-semibold text-white/85">EVERY POINT. EVERY POSSIBILITY.</p>
        </div>
      </div>

      {/* Mobile/tablet brand banner */}
      <div className="lg:hidden w-full h-48 sm:h-56 relative shrink-0 flex items-center justify-center bg-gradient-to-br from-[#0040A8] via-[#0056D2] to-[#4FC3F7]">
        <div className="text-center text-white px-6">
          <p className="text-2xl font-extrabold tracking-tight">ZEYPOINT</p>
          <p className="mt-2 text-[10px] tracking-[0.18em] font-semibold text-white/85">EVERY POINT. EVERY POSSIBILITY.</p>
        </div>
      </div>

      {/* Right — content */}
      <div className="flex-1 lg:w-1/2 flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-16 lg:py-16 max-w-xl w-full mx-auto">
          {/* Branding */}
          <div className="mb-8">
            <ZeypointLogo variant="full" to="/" size={24} />
            <p className="text-[9px] font-bold tracking-[0.18em] text-[#4A4A4A] mt-2">EVERY POINT. EVERY POSSIBILITY.</p>
          </div>

          {/* Hero copy */}
          <div className="mb-8">
            <h1 className="font-serif text-4xl lg:text-5xl leading-[1.05] text-[#1A1D23]">
              We can be Heroes,<br />Just for one day
            </h1>
            <p className="text-sm text-[#4A4A4A] mt-4 leading-relaxed max-w-md">
              Join compassionate caregivers across Georgia earning great pay while brightening a neighbor's day — flexible visits that fit around your life.
            </p>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 text-red-600 text-xs text-center mb-3">{error}</div>
          )}

          {/* WELCOME */}
          {mode === "welcome" && (
            <div className="space-y-3">
              <button onClick={() => { setMode("login"); setError(""); }} className={btnPrimary} style={{ backgroundColor: ROYAL }}>
                <LogIn className="w-4 h-4" /> LOG IN
              </button>
              <button onClick={() => { setMode("signup"); setError(""); }} className={btnOutline}>
                <UserPlus className="w-4 h-4" /> SIGN UP
              </button>
            </div>
          )}

          {/* Back link */}
          {mode !== "welcome" && (
            <button onClick={() => { setMode("welcome"); setError(""); }} className="flex items-center gap-1 text-xs font-medium text-[#4A4A4A] hover:text-[#1A1D23] mb-4">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          )}

          {/* SIGN IN */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="email" className={labelCls}>EMAIL</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldCls} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className={labelCls}>PASSWORD</Label>
                  <Link to="/forgot-password" className="text-[10px] font-medium text-[#0056D2] hover:underline">Forgot?</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="password" type={showPwd ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className={fieldCls + " pr-10"} required />
                  <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" tabIndex={-1}>
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className={btnPrimary} style={{ backgroundColor: ROYAL }}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</> : <>LOG IN <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          {/* SIGN UP */}
          {mode === "signup" && (
            <form onSubmit={handleSignup} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="phone" className={labelCls}>PHONE</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="phone" type="tel" autoComplete="tel" placeholder="(555) 123-4567" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldCls} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signupEmail" className={labelCls}>EMAIL</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="signupEmail" type="email" autoComplete="email" autoFocus placeholder="you@example.com" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} className={fieldCls} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signupPassword" className={labelCls}>PASSWORD</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="signupPassword" type={showSignupPwd ? "text" : "password"} autoComplete="new-password" placeholder="••••••••" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} className={fieldCls + " pr-10"} required />
                  <button type="button" onClick={() => setShowSignupPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" tabIndex={-1}>
                    {showSignupPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className={labelCls}>CONFIRM PASSWORD</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input id="confirmPassword" type={showConfirmPwd ? "text" : "password"} autoComplete="new-password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={fieldCls + " pr-10"} required />
                  <button type="button" onClick={() => setShowConfirmPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" tabIndex={-1}>
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className={btnPrimary} style={{ backgroundColor: ROYAL }}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : <>CREATE ACCOUNT <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          {/* OTP */}
          {mode === "otp" && (
            <div className="space-y-3 text-center">
              <p className="text-sm text-[#4A4A4A]">We sent a code to {signupEmail}</p>
              <div className="flex justify-center py-1">
                <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode} autoFocus autoComplete="one-time-code">
                  <InputOTPGroup>
                    <InputOTPSlot index={0} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                    <InputOTPSlot index={1} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                    <InputOTPSlot index={2} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                    <InputOTPSlot index={3} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                    <InputOTPSlot index={4} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                    <InputOTPSlot index={5} className="bg-white border-[#E0E0E0] text-[#1A1D23] h-12 w-10 text-lg font-bold" />
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <button onClick={handleVerify} disabled={loading || otpCode.length < 6} className={btnPrimary} style={{ backgroundColor: ROYAL }}>
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</> : <>VERIFY <ArrowRight className="w-4 h-4" /></>}
              </button>
              <p className="text-xs text-[#4A4A4A]">
                Didn't receive the code?{" "}
                <button onClick={handleResend} className="font-bold text-[#0056D2] hover:underline">Resend</button>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}