// Caregiver onboarding: profile + emergency contact, location + availability, payout method
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/apiClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Loader2, ArrowRight, ArrowLeft, PartyPopper, CreditCard, Landmark, Check, ShieldCheck, Camera, Upload, FileText } from "lucide-react";
import ZeypointLogo from "@/components/zeypoint/ZeypointLogo";
import OnboardingDocuments from "@/components/zeypoint/OnboardingDocuments";
import OnboardingLicenseExperience from "@/components/zeypoint/OnboardingLicenseExperience";
import OnboardingReviewAttest from "@/components/zeypoint/OnboardingReviewAttest";
import { US_STATES, CITIES_BY_STATE } from "@/lib/usStates";
import { toast } from "@/components/ui/use-toast";

const PROFESSIONS = ["PCA", "CNA", "CMA", "Medication Aide", "LPN", "LVN", "RN", "Caregiver", "Home Health Aide", "Direct Support Professional", "Medical Assistant", "Hospitality Support Worker"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const NAVY = "#2E1A47";
const ORANGE = "#0288D1";

function detectBrand(num) {
  const n = (num || "").replace(/\s/g, "");
  if (n.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "Amex";
  if (/^6/.test(n)) return "Discover";
  return "Card";
}

export default function Onboarding() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [docsReady, setDocsReady] = useState(false);
  const [licenseReady, setLicenseReady] = useState(false);
  const [attestReady, setAttestReady] = useState(false);
  const [form, setForm] = useState({
    first_name: "", last_name: "", preferred_name: "", profession: "", profile_photo: "",
    emergency_contact_name: "", emergency_contact_phone: "",
    phone: "", city: "", state: "", zip: "", years_experience: "",
    available_days: [],
    has_transportation: false,
    payout_method: "",
    card_number: "", card_name: "", card_exp: "", card_cvc: "",
    bank_routing: "", bank_account: "", bank_account_type: "checking",
    license_number: "", license_state: "", experience_months: "",
    employment_history: [], facility_type_experience: [],
    background_check_consent: false, skills_attested: false,
    electronic_signature: "", attestation_accepted: false,
  });

  useEffect(() => {
    api.auth.me()
      .then((u) => {
        setUser(u);
        if (u?.phone) setForm((f) => ({ ...f, phone: u.phone }));
      })
      .catch(() => setUser({}));
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target ? e.target.value : e }));
  const toggleDay = (d) => setForm((f) => {
    const has = f.available_days.includes(d);
    return { ...f, available_days: has ? f.available_days.filter((x) => x !== d) : [...f.available_days, d] };
  });

  const canNext0 = form.first_name.trim() && form.last_name.trim() && form.profession && !!form.profile_photo;
  const canNext1 = form.city.trim() && form.state;
  const canNext2 = (() => {
    if (form.payout_method === "card") {
      const digits = form.card_number.replace(/\s/g, "");
      return digits.length >= 15 && /^\d{2}\/\d{2}$/.test(form.card_exp) && form.card_cvc.replace(/\s/g, "").length >= 3;
    }
    if (form.payout_method === "bank") {
      return /^\d{9}$/.test(form.bank_routing.replace(/\s/g, "")) && form.bank_account.replace(/\s/g, "").length >= 4;
    }
    return false;
  })();

  const saveProfile = async () => {
    if (!user?.id) {
      toast({ title: "Session not ready", description: "Please wait a moment and try again." });
      return;
    }
    setSaving(true);
    try {
      const phone = form.phone.trim();
      const meUpdates = {};
      if (phone && phone !== user.phone) meUpdates.phone = phone;
      if (form.profile_photo && form.profile_photo !== user.profile_photo) meUpdates.profile_photo = form.profile_photo;
      if (Object.keys(meUpdates).length) {
        try { await api.auth.updateMe(meUpdates); } catch {}
      }
      const payload = {
        user_id: user.id,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        preferred_name: form.preferred_name.trim(),
        profile_photo: form.profile_photo,
        profession: form.profession,
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: form.emergency_contact_phone.trim(),
        available_days: form.available_days,
        transportation: !!form.has_transportation,
        phone,
        city: form.city.trim(),
        state: form.state,
        zip: form.zip.trim(),
        years_experience: form.years_experience ? Number(form.years_experience) : undefined,
        license_number: form.license_number.trim(),
        license_state: form.license_state,
        experience_months: form.experience_months ? Number(form.experience_months) : undefined,
        employment_history: form.employment_history,
        facility_type_experience: form.facility_type_experience,
        background_check_consent: !!form.background_check_consent,
        background_check_status: form.background_check_consent ? "consented" : "not_started",
        skills_assessment_status: form.skills_attested ? "passed" : "not_started",
        skills_assessment_date: form.skills_attested ? new Date().toISOString().slice(0, 10) : undefined,
        electronic_signature: form.electronic_signature.trim(),
        attestation_accepted_at: form.attestation_accepted ? new Date().toISOString() : undefined,
        onboarding_status: "submitted",
        onboarding_submitted_at: new Date().toISOString(),
        active: false,
        verification_status: "pending",
      };
      if (form.payout_method === "card") {
        const digits = form.card_number.replace(/\s/g, "");
        payload.payout_method = "card";
        payload.payout_speed = "instant";
        payload.card_last4 = digits.slice(-4);
        payload.card_brand = detectBrand(digits);
        const [mm, yy] = form.card_exp.split("/");
        payload.card_exp_month = Number(mm);
        payload.card_exp_year = 2000 + Number(yy);
      } else if (form.payout_method === "bank") {
        payload.payout_method = "bank";
        payload.payout_speed = "standard";
        payload.bank_routing = form.bank_routing.replace(/\s/g, "");
        payload.bank_account_last4 = form.bank_account.replace(/\s/g, "").slice(-4);
        payload.bank_account_type = form.bank_account_type;
      }
      let existing = null;
      try {
        const list = await api.entities.CaregiverProfile.filter({ user_id: user.id });
        existing = list && list[0];
      } catch {}
      if (existing) {
        await api.entities.CaregiverProfile.update(existing.id, payload);
      } else {
        await api.entities.CaregiverProfile.create(payload);
      }
      setStep(6);
    } catch (err) {
      toast({ title: "Could not save profile", description: err.message || "Please try again" });
    } finally {
      setSaving(false);
    }
  };

  const displayName = form.preferred_name.trim() || form.first_name.trim();

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-8 h-8 border-4 border-blue-200 border-t-[#0288D1] rounded-full animate-spin" />
      </div>
    );
  }

  if (step === 6) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center px-6 bg-white max-w-md mx-auto">
        <div className="mb-8"><ZeypointLogo variant="full" /></div>
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6" style={{ backgroundColor: ORANGE }}>
          <PartyPopper className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: NAVY }}>
          Welcome, {displayName}!
        </h1>
        <p className="mt-3 text-sm text-gray-600 leading-relaxed max-w-xs">
          Your application is submitted. Our team is reviewing your profile, credentials, and background check. We'll notify you once you're approved to work shifts.
        </p>
        <Button
          className="mt-8 w-full h-12 text-sm font-bold"
          style={{ backgroundColor: ORANGE }}
          onClick={() => navigate("/app")}
        >
          Enter ZEYPOINT <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white max-w-md mx-auto">
      <div className="px-6 pt-8 pb-4">
        <ZeypointLogo variant="full" />
      </div>
      <div className="px-6">
        <div className="flex gap-2 mb-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full" style={i <= step ? { backgroundColor: ORANGE } : { backgroundColor: "#E5E7EB" }} />
          ))}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: NAVY }}>
          {step === 0 ? "Let's set up your profile" : step === 1 ? "Where are you based?" : step === 2 ? "How do you want to get paid?" : step === 3 ? "License & experience" : step === 4 ? "Upload your documents" : "Review & sign"}
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          {step === 0 ? "This is how facilities will see you." : step === 1 ? "We'll match you with shifts near you." : step === 2 ? "Choose a payout method. You can change this later." : step === 3 ? "Tell us about your license and background." : step === 4 ? "Required before you can work any shift." : "Sign to submit your application for review."}
        </p>
      </div>

      <div className="flex-1 px-6 py-6 space-y-4">
        {step === 0 && (
          <>
            <div className="flex flex-col items-center pb-2">
              <label className="relative cursor-pointer group">
                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#2E1A47] to-[#0288D1] flex items-center justify-center text-white text-3xl font-bold overflow-hidden ring-4 ring-blue-50">
                  {form.profile_photo
                    ? <img src={form.profile_photo} alt="profile" className="w-full h-full object-cover" />
                    : (form.first_name || form.preferred_name || user?.full_name || "U")[0]}
                </div>
                <div className="absolute inset-0 rounded-full flex items-center justify-center bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploadingPhoto ? <Loader2 className="w-6 h-6 text-white animate-spin" /> : <Camera className="w-7 h-7 text-white" />}
                </div>
                <input type="file" accept="image/*" className="hidden" disabled={uploadingPhoto} onChange={async (e) => {
                  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
                  setUploadingPhoto(true);
                  try {
                    const { file_url } = await api.integrations.Core.UploadFile({ file: f });
                    setForm((p) => ({ ...p, profile_photo: file_url }));
                  } catch (err) {
                    toast({ title: "Upload failed", variant: "destructive" });
                  } finally { setUploadingPhoto(false); }
                }} />
              </label>
              <div className="flex items-center gap-1.5 mt-3">
                {form.profile_photo && <Check className="w-4 h-4 text-[#159447]" />}
                <p className="text-sm font-semibold" style={{ color: NAVY }}>{form.profile_photo ? "Photo added" : "Add your profile photo"}</p>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{form.profile_photo ? "Tap to change it anytime." : "Tap the circle to upload — required so facilities can see who's coming."}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="first">First name</Label>
                <Input id="first" value={form.first_name} onChange={set("first_name")} className="h-11" placeholder="Jordan" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="last">Last name</Label>
                <Input id="last" value={form.last_name} onChange={set("last_name")} className="h-11" placeholder="Carter" required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pref">Preferred name <span className="text-gray-400 font-normal">(optional)</span></Label>
              <Input id="pref" value={form.preferred_name} onChange={set("preferred_name")} className="h-11" placeholder="What should we call you?" />
            </div>
            <div className="space-y-1.5">
              <Label>Profession</Label>
              <Select value={form.profession} onValueChange={set("profession")}>
                <SelectTrigger className="h-11"><SelectValue placeholder="Select your role" /></SelectTrigger>
                <SelectContent>
                  {PROFESSIONS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="pt-3 border-t border-gray-100">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-[#159447]" />
                <p className="text-xs font-bold text-gray-700">Emergency contact</p>
              </div>
              <p className="text-[11px] text-gray-400 mb-3">Who should we reach if something happens during a shift?</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ec_name">Contact name</Label>
                  <Input id="ec_name" value={form.emergency_contact_name} onChange={set("emergency_contact_name")} className="h-11" placeholder="Jane Carter" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ec_phone">Contact phone</Label>
                  <Input id="ec_phone" type="tel" value={form.emergency_contact_phone} onChange={set("emergency_contact_phone")} className="h-11" placeholder="(555) 123-4567" />
                </div>
              </div>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" type="tel" value={form.phone} onChange={set("phone")} className="h-11" placeholder="(555) 123-4567" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>State</Label>
                <Select value={form.state} onValueChange={(v) => {
                  setForm((f) => ({ ...f, state: v, city: CITIES_BY_STATE[v] && !CITIES_BY_STATE[v].includes(f.city) ? "" : f.city }));
                }}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="GA" /></SelectTrigger>
                  <SelectContent>
                    {US_STATES.map((s) => <SelectItem key={s.code} value={s.code}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="zip">ZIP</Label>
                <Input id="zip" value={form.zip} onChange={set("zip")} className="h-11" placeholder="30303" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city">City</Label>
              {CITIES_BY_STATE[form.state] ? (
                <Select value={form.city} onValueChange={set("city")}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Select city" /></SelectTrigger>
                  <SelectContent>
                    {CITIES_BY_STATE[form.state].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input id="city" value={form.city} onChange={set("city")} className="h-11" placeholder="Enter city" required />
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp">Years of experience <span className="text-gray-400 font-normal">(optional)</span></Label>
              <Input id="exp" type="number" min="0" value={form.years_experience} onChange={set("years_experience")} className="h-11" placeholder="5" />
            </div>
            <div className="space-y-1.5 pt-1">
              <Label>Available days</Label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => {
                  const on = form.available_days.includes(d);
                  return (
                    <button key={d} type="button" onClick={() => toggleDay(d)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${on ? "bg-[#0288D1] text-white border-[#0288D1]" : "bg-white text-gray-600 border-gray-200"}`}>
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5">
              <div>
                <p className="text-sm font-semibold text-gray-800">Reliable transportation</p>
                <p className="text-xs text-gray-400">Can you get to shifts reliably?</p>
              </div>
              <button type="button" onClick={() => setForm((f) => ({ ...f, has_transportation: !f.has_transportation }))}
                className={`relative w-12 h-7 rounded-full transition-colors ${form.has_transportation ? "bg-[#0288D1]" : "bg-gray-300"}`}>
                <span className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${form.has_transportation ? "left-6" : "left-1"}`} />
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setForm((f) => ({ ...f, payout_method: "card" }))}
                className={`rounded-2xl border-2 p-4 text-left transition-colors ${form.payout_method === "card" ? "border-[#0288D1] bg-blue-50" : "border-gray-200 bg-white"}`}>
                <div className="flex items-center justify-between mb-2">
                  <CreditCard className="w-6 h-6 text-[#0288D1]" />
                  {form.payout_method === "card" && <Check className="w-4 h-4 text-[#0288D1]" />}
                </div>
                <p className="text-sm font-bold text-gray-900">Instant</p>
                <p className="text-xs text-gray-500">Debit card · minutes</p>
              </button>
              <button type="button" onClick={() => setForm((f) => ({ ...f, payout_method: "bank" }))}
                className={`rounded-2xl border-2 p-4 text-left transition-colors ${form.payout_method === "bank" ? "border-[#0288D1] bg-blue-50" : "border-gray-200 bg-white"}`}>
                <div className="flex items-center justify-between mb-2">
                  <Landmark className="w-6 h-6 text-[#2E1A47]" />
                  {form.payout_method === "bank" && <Check className="w-4 h-4 text-[#0288D1]" />}
                </div>
                <p className="text-sm font-bold text-gray-900">Standard</p>
                <p className="text-xs text-gray-500">Bank ACH · 1-3 days</p>
              </button>
            </div>

            {form.payout_method === "card" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cardnum">Card number</Label>
                  <Input id="cardnum" inputMode="numeric" value={form.card_number} onChange={set("card_number")} className="h-11" placeholder="4242 4242 4242 4242" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cardname">Name on card</Label>
                  <Input id="cardname" value={form.card_name} onChange={set("card_name")} className="h-11" placeholder="Jordan Carter" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cardexp">Expiry (MM/YY)</Label>
                    <Input id="cardexp" value={form.card_exp} onChange={set("card_exp")} className="h-11" placeholder="08/27" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cardcvc">CVC</Label>
                    <Input id="cardcvc" inputMode="numeric" value={form.card_cvc} onChange={set("card_cvc")} className="h-11" placeholder="123" />
                  </div>
                </div>
              </div>
            )}

            {form.payout_method === "bank" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="routing">Routing number</Label>
                  <Input id="routing" inputMode="numeric" value={form.bank_routing} onChange={set("bank_routing")} className="h-11" placeholder="021000021" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="acct">Account number</Label>
                  <Input id="acct" inputMode="numeric" value={form.bank_account} onChange={set("bank_account")} className="h-11" placeholder="000123456789" />
                </div>
                <div className="space-y-1.5">
                  <Label>Account type</Label>
                  <Select value={form.bank_account_type} onValueChange={set("bank_account_type")}>
                    <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="checking">Checking</SelectItem>
                      <SelectItem value="savings">Savings</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 rounded-xl bg-gray-50 p-3">
              <ShieldCheck className="w-4 h-4 text-[#159447] mt-0.5 shrink-0" />
              <p className="text-[11px] text-gray-500 leading-relaxed">
                ZEYPOINT payouts are processed securely. We store only the last 4 digits of your card/account and your routing number. Full details are verified by our payment partner before your first payout.
              </p>
            </div>
          </>
        )}

        {step === 3 && (
          <OnboardingLicenseExperience
            value={{ license_number: form.license_number, license_state: form.license_state, years_experience: form.years_experience, experience_months: form.experience_months, employment_history: form.employment_history, facility_type_experience: form.facility_type_experience }}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
            onReadyChange={setLicenseReady}
          />
        )}

        {step === 4 && (
          <OnboardingDocuments userId={user?.id} onReadyChange={setDocsReady} />
        )}

        {step === 5 && (
          <OnboardingReviewAttest
            value={{ background_check_consent: form.background_check_consent, skills_attested: form.skills_attested, electronic_signature: form.electronic_signature, attestation_accepted: form.attestation_accepted }}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
            onReadyChange={setAttestReady}
            legalName={`${form.first_name} ${form.last_name}`.trim()}
          />
        )}
      </div>

      <div className="px-6 pb-8 flex gap-3">
        {step > 0 && (
          <Button variant="outline" className="h-12 px-5" onClick={() => setStep((s) => s - 1)}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
        )}
        {step < 5 ? (
          <Button className="flex-1 h-12 font-bold" disabled={step === 0 ? !canNext0 : step === 1 ? !canNext1 : step === 2 ? !canNext2 : step === 3 ? !licenseReady : !docsReady} style={{ backgroundColor: ORANGE }} onClick={() => setStep((s) => s + 1)}>
            Continue <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button className="flex-1 h-12 font-bold" disabled={!attestReady || saving} style={{ backgroundColor: ORANGE }} onClick={saveProfile}>
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Submitting...</> : <>Submit application <ArrowRight className="w-4 h-4 ml-2" /></>}
          </Button>
        )}
      </div>
    </div>
  );
}