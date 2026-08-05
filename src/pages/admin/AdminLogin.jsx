import React, { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/apiClient";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Lock, Loader2, Shield, ArrowRight, UserPlus } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import ZeypointLogo from "@/components/zeypoint/ZeypointLogo";

const NAVY = "#1a1a4a";
const ORANGE = "#0288D1";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.auth.loginViaEmailPassword(email, password);
      window.location.href = "/admin";
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    api.auth.loginWithProvider("google", "/admin");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Top brand band */}
      <div className="px-6 pt-12 pb-6 flex flex-col items-center text-center">
        <div className="flex justify-center mb-6">
          <ZeypointLogo variant="full" to="/admin" />
        </div>
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3" style={{ backgroundColor: `${NAVY}10` }}>
          <Shield className="w-6 h-6" style={{ color: NAVY }} />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: NAVY }}>Admin Sign In</h1>
        <p className="text-sm text-gray-500 mt-1.5">Manage your platform with secure access</p>
      </div>

      {/* Curved purple bottom panel */}
      <div className="flex-1 relative mt-4">
        <svg className="absolute top-0 left-0 w-full" viewBox="0 0 375 40" preserveAspectRatio="none" style={{ height: 32 }}>
          <path d="M0,40 C100,0 275,0 375,40 Z" fill={NAVY} />
        </svg>
        <div className="absolute inset-0 top-8 flex items-center justify-center px-6">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-xl border border-gray-100 p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm text-center">{error}</div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-xs font-semibold text-gray-600">EMAIL</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="admin-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    placeholder="admin@zeypoint.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-11"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password" className="text-xs font-semibold text-gray-600">PASSWORD</Label>
                  <Link to="/forgot-password" className="text-xs font-medium" style={{ color: ORANGE }}>Forgot?</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    id="admin-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-11"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-60 transition-transform active:scale-[0.98]"
                style={{ backgroundColor: ORANGE }}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    LOG IN <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
                <span className="bg-white px-3 text-gray-400">OR SIGN IN WITH</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleGoogle}
                className="h-10 rounded-xl border border-gray-200 flex items-center justify-center gap-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <GoogleIcon className="w-4 h-4" />
                Google
              </button>
            </div>

            <div className="pt-2 text-center">
              <Link to="/register" className="text-xs text-gray-500 hover:underline inline-flex items-center gap-1">
                <UserPlus className="w-3 h-3" /> Request admin access
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}