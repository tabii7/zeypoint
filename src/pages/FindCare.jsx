import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import {
  Heart, ArrowRight, ArrowLeft, Check, Loader2, Mail, Phone, MapPin, User,
  CalendarClock, ClipboardList, CheckCircle2, Stethoscope, Accessibility, Sparkles,
} from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

const PATHWAYS = {
  home_care: {
    label: 'Home Care',
    blurb: 'Everyday in-home support — companionship, personal care, respite, and private-duty nursing.',
    icon: Heart,
    services: ['Home Care', 'Companion Care', 'Personal Care', 'Respite Care', 'Private-Duty Care', 'Request a Caregiver', 'Get a Care Assessment'],
  },
  dbhdd: {
    label: 'DBHDD / Developmental Disability Support',
    blurb: 'Georgia DBHDD-aligned services for individuals with intellectual or developmental disabilities.',
    icon: Accessibility,
    services: ['Community Living Support', 'In-Home Respite', 'Developmental Disability Support', 'Family Support', 'DBHDD Caregiver', 'Companion Care', 'Personal Care', 'Respite Care', 'Private-Duty Care', 'Request a Caregiver', 'Get a Care Assessment'],
  },
};

const CARE_FOR_OPTIONS = ['Myself', 'Spouse / Partner', 'Parent', 'Child', 'Other family member', 'Friend or neighbor', 'Someone I represent'];

const STEPS = ['Care pathway', 'Services', 'Who it’s for', 'Your details'];

export default function FindCare() {
  const [step, setStep] = useState(0);
  const [pathway, setPathway] = useState('');
  const [services, setServices] = useState([]);
  const [careFor, setCareFor] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [timeline, setTimeline] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const toggleService = (s) =>
    setServices((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  const canNext =
    step === 0 ? !!pathway : step === 2 ? !!careFor : step === 3 ? !!contactName && !!email : true;

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const submit = async () => {
    if (!contactName || !email) {
      toast({ title: 'Please add your name and email' });
      return;
    }
    setSubmitting(true);
    try {
      await api.functions.invoke('submitCareRequest', {
        pathway,
        services,
        care_for: careFor,
        recipient_name: recipientName,
        contact_name: contactName,
        email,
        phone,
        location,
        timeline,
        notes,
      });
      setDone(true);
    } catch (err) {
      toast({ title: 'Something went wrong', description: err.message, variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const activeServices = pathway ? PATHWAYS[pathway].services : [];

  return (
    <div className="min-h-screen bg-[#F2F8FD]">
      {/* Nav */}
      <header className="sticky top-0 z-40 bg-[#F2F8FD]/90 backdrop-blur-md border-b border-[#E6E8EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 md:h-24 flex items-center justify-between">
          <ZeypointLogo variant="full" to="/" />
          <div className="flex items-center gap-2">
            <Link to="/login" className="px-4 py-2 text-sm font-semibold text-[#2E1A47] hover:bg-purple-50 rounded-lg transition-colors">Sign In</Link>
            <Link to="/find-care" className="px-4 py-2 text-sm font-semibold text-white bg-[#0288D1] hover:bg-[#5BC4F0] rounded-lg transition-colors">Find Care</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#0288D1]/10 rounded-full blur-3xl" />
        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/70 border border-[#E6E8EF] rounded-full text-xs font-semibold text-[#2E1A47] mb-4">
            <Heart className="w-3.5 h-3.5 text-[#0288D1]" /> Find Care
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#172033] leading-tight">
            Tell us what kind of care you need
          </h1>
          <p className="mt-3 text-base text-[#667085] max-w-xl mx-auto leading-relaxed">
            Answer a few quick questions and a ZEYPOINT care advisor will reach out to match your family with the right support.
          </p>
        </div>
      </section>

      {/* Questionnaire card */}
      <section className="max-w-2xl mx-auto px-4 sm:px-6 pb-20">
        {done ? (
          <SuccessCard contactName={contactName} email={email} pathway={pathway} />
        ) : (
          <div className="bg-white rounded-3xl border border-[#E6E8EF] zey-shadow-card overflow-hidden">
            {/* Stepper */}
            <div className="px-6 pt-6">
              <div className="flex items-center gap-2">
                {STEPS.map((label, i) => (
                  <div key={label} className="flex-1 flex items-center gap-2">
                    <div className={`flex items-center gap-2 ${i < step ? 'text-[#0288D1]' : i === step ? 'text-[#2E1A47]' : 'text-gray-300'}`}>
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${i < step ? 'bg-[#0288D1] text-white border-[#0288D1]' : i === step ? 'bg-[#2E1A47] text-white border-[#2E1A47]' : 'bg-white border-gray-200'}`}>
                        {i < step ? <Check className="w-3.5 h-3.5" /> : i + 1}
                      </span>
                      <span className={`text-[11px] font-semibold hidden sm:block ${i === step ? 'text-[#2E1A47]' : 'text-gray-400'}`}>{label}</span>
                    </div>
                    {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? 'bg-[#0288D1]' : 'bg-gray-200'}`} />}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {/* Step 0 — Pathway */}
              {step === 0 && (
                <div>
                  <StepTitle icon={ClipboardList} title="Which care pathway are you exploring?" hint="Choose the option that best fits your situation — you can change it later." />
                  <div className="grid sm:grid-cols-2 gap-3">
                    {Object.entries(PATHWAYS).map(([key, p]) => {
                      const Icon = p.icon;
                      const active = pathway === key;
                      return (
                        <button key={key} onClick={() => { setPathway(key); setServices([]); }} className={`text-left p-4 rounded-2xl border-2 transition-all ${active ? 'border-[#0288D1] bg-[#0288D1]/5' : 'border-[#E6E8EF] hover:border-[#9BC9E8]'}`}>
                          <div className="flex items-center justify-between">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${active ? 'bg-[#0288D1] text-white' : 'bg-[#2E1A47]/10 text-[#2E1A47]'}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            {active && <Check className="w-5 h-5 text-[#0288D1]" />}
                          </div>
                          <h3 className="mt-3 font-bold text-[#172033] text-sm">{p.label}</h3>
                          <p className="mt-1 text-xs text-[#667085] leading-relaxed">{p.blurb}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 1 — Services */}
              {step === 1 && (
                <div>
                  <StepTitle icon={Sparkles} title="Which services are you interested in?" hint="Select any that apply — this is optional. You can skip and we’ll help you decide." />
                  <div className="flex flex-wrap gap-2">
                    {activeServices.map((s) => {
                      const active = services.includes(s);
                      return (
                        <button key={s} onClick={() => toggleService(s)} className={`px-3.5 py-2 rounded-full text-sm font-medium border transition-all ${active ? 'bg-[#0288D1] text-white border-[#0288D1]' : 'bg-white text-[#2E1A47] border-[#E6E8EF] hover:border-[#9BC9E8]'}`}>
                          {active && <Check className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />} {s}
                        </button>
                      );
                    })}
                  </div>
                  {services.length > 0 && (
                    <p className="mt-4 text-xs text-[#667085]">{services.length} selected: {services.join(', ')}</p>
                  )}
                </div>
              )}

              {/* Step 2 — Who it's for */}
              {step === 2 && (
                <div>
                  <StepTitle icon={User} title="Who is the care for?" hint="Tell us who will be receiving support." />
                  <div className="grid sm:grid-cols-2 gap-2">
                    {CARE_FOR_OPTIONS.map((opt) => {
                      const active = careFor === opt;
                      return (
                        <button key={opt} onClick={() => setCareFor(opt)} className={`px-4 py-3 rounded-xl text-sm font-medium border-2 text-left transition-all ${active ? 'border-[#0288D1] bg-[#0288D1]/5 text-[#172033]' : 'border-[#E6E8EF] text-[#2E1A47] hover:border-[#9BC9E8]'}`}>
                          {active && <Check className="w-4 h-4 inline mr-1.5 -mt-0.5 text-[#0288D1]" />} {opt}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4">
                    <FieldLabel>Recipient’s name (optional)</FieldLabel>
                    <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="The person receiving care" className={inputCls} />
                  </div>
                </div>
              )}

              {/* Step 3 — Contact details */}
              {step === 3 && (
                <div className="space-y-3">
                  <StepTitle icon={Mail} title="How can we reach you?" hint="We’ll only use this to follow up about your care request." />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <FieldLabel>Your name</FieldLabel>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input value={contactName} onChange={(e) => setContactName(e.target.value)} className={inputCls + ' pl-9'} placeholder="Jane Doe" required />
                      </div>
                    </div>
                    <div>
                      <FieldLabel>Email</FieldLabel>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls + ' pl-9'} placeholder="you@example.com" required />
                      </div>
                    </div>
                    <div>
                      <FieldLabel>Phone (optional)</FieldLabel>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls + ' pl-9'} placeholder="(555) 123-4567" />
                      </div>
                    </div>
                    <div>
                      <FieldLabel>City / ZIP (optional)</FieldLabel>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls + ' pl-9'} placeholder="Atlanta, GA" />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel>When do you need care? (optional)</FieldLabel>
                      <div className="relative">
                        <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input value={timeline} onChange={(e) => setTimeline(e.target.value)} className={inputCls + ' pl-9'} placeholder="ASAP, within 2 weeks, specific dates…" />
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel>Anything else we should know? (optional)</FieldLabel>
                      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputCls + ' resize-none'} placeholder="Tell us about the person’s needs, schedule, or preferences." />
                    </div>
                  </div>
                </div>
              )}

              {/* Nav buttons */}
              <div className="mt-7 flex items-center justify-between">
                {step > 0 ? (
                  <button onClick={back} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#667085] hover:text-[#2E1A47]">
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                ) : <span />}

                {step < STEPS.length - 1 ? (
                  <button onClick={next} disabled={!canNext} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white text-sm bg-[#0288D1] hover:bg-[#5BC4F0] disabled:opacity-50 transition-colors">
                    Continue <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button onClick={submit} disabled={submitting} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white text-sm bg-[#2E1A47] hover:bg-[#5A2AA8] disabled:opacity-60 transition-colors">
                    {submitting ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting…</> : <>Submit request <ArrowRight className="w-4 h-4" /></>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

const inputCls = 'w-full h-11 bg-white border border-[#E6E8EF] text-[#172033] rounded-xl focus:border-[#0288D1] focus:ring-0 outline-none text-sm placeholder:text-gray-400';

function StepTitle({ icon: Icon, title, hint }) {
  return (
    <div className="mb-5">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-[#0288D1]/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#0288D1]" />
        </div>
        <h2 className="text-lg font-bold text-[#172033]">{title}</h2>
      </div>
      <p className="mt-1.5 text-sm text-[#667085] leading-relaxed">{hint}</p>
    </div>
  );
}

function FieldLabel({ children }) {
  return <label className="block text-[11px] font-semibold tracking-wide text-[#4A4A4A] mb-1.5">{children}</label>;
}

function SuccessCard({ contactName, email, pathway }) {
  return (
    <div className="bg-white rounded-3xl border border-[#E6E8EF] zey-shadow-card p-8 text-center">
      <div className="w-16 h-16 rounded-full bg-[#0288D1]/10 flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-8 h-8 text-[#0288D1]" />
      </div>
      <h2 className="text-2xl font-extrabold text-[#172033]">Thank you, {contactName.split(' ')[0] || 'there'}!</h2>
      <p className="mt-2 text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
        Your {pathway === 'dbhdd' ? 'DBHDD / developmental disability' : 'home care'} request has been received. A ZEYPOINT care advisor will reach out to you at <span className="font-semibold text-[#172033]">{email}</span> within one business day.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white text-sm bg-[#2E1A47] hover:bg-[#5A2AA8] transition-colors">
          Back to home <ArrowRight className="w-4 h-4" />
        </Link>
        <Link to="/login" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-[#2E1A47] text-sm bg-white border border-[#E6E8EF] hover:bg-gray-50 transition-colors">
          Sign in
        </Link>
      </div>
    </div>
  );
}