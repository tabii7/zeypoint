import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/api/apiClient";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import ZeypointLogo from "@/components/zeypoint/ZeypointLogo";
import { Mail, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const PURPLE = "#2D1B50";
const ORANGE = "#0288D1";
const NAVY = "#2E1A47";

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get("email") || "";
  const phone = params.get("phone") || "";
  const refId = params.get("ref");

  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await api.auth.verifyOtp({ email, otpCode });
      if (result?.access_token) api.auth.setToken(result.access_token);
      if (phone) {
        try { await api.auth.updateMe({ phone }); } catch {}
      }
      if (refId) {
        try { await api.entities.Referral.create({ referrer_id: refId, referred_email: email, status: "joined" }); } catch {}
      }
      let dest = "/onboarding";
      try {
        const me = await api.auth.me();
        if (me?.role === "admin") {
          dest = "/admin";
        } else {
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
    if (otpCode.length === 6 && !loading) handleVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpCode]);

  const handleResend = async () => {
    setResending(true);
    setError("");
    try {
      await api.auth.resendOtp(email);
      toast({ title: "Code sent", description: "Check your email for the new code." });
    } catch (err) {
      setError(err.message || "Failed to resend code");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white max-w-md mx-auto">
      <div className="flex-1 flex flex-col items-center text-center px-6 pt-10">
        <div className="flex justify-center mb-6">
          <ZeypointLogo variant="full" />
        </div>

        <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "#FFF1E6" }}>
          <Mail className="w-7 h-7" style={{ color: ORANGE }} />
        </div>

        <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: NAVY }}>
          Please verify your email
        </h1>
        <p className="text-sm text-gray-600 mt-2 leading-relaxed max-w-xs">
          Check your email for the verification code. We sent it to{" "}
          <span className="font-semibold text-gray-900">{email || "your email"}</span>.
        </p>
        <p className="text-xs text-gray-500 mt-1">You must verify your email before logging in.</p>
      </div>

      <div className="px-6 pb-8 space-y-3 border-t border-gray-100">
          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 text-red-600 text-xs text-center">{error}</div>
          )}

          <div className="text-center">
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
          </div>

          <button
            onClick={handleVerify}
            disabled={loading || otpCode.length < 6}
            className="w-full h-11 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-transform active:scale-[0.98]"
            style={{ backgroundColor: ORANGE }}
          >
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</> : <>VERIFY <ArrowRight className="w-4 h-4" /></>}
          </button>

          <p className="text-xs text-gray-600 text-center">
            Didn't receive the code?{" "}
            <button onClick={handleResend} disabled={resending} className="font-bold text-[#0288D1] hover:underline disabled:opacity-50">
              {resending ? "Sending..." : "Resend code"}
            </button>
          </p>

          <button onClick={() => navigate("/login")} className="w-full pt-2 flex items-center justify-center gap-1 text-xs font-medium text-gray-600 hover:text-[#1A1D23]">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to login
          </button>
      </div>
    </div>
  );
}