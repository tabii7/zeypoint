import React from 'react';
import { Link } from 'react-router-dom';
import { Search, CalendarCheck, Banknote, ClipboardList, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';

const perks = [
  { icon: Search, title: 'Discover shifts near you', desc: 'Filter by profession, distance, pay, and shift type.' },
  { icon: CalendarCheck, title: 'Work on your schedule', desc: 'Claim instant shifts or apply for the ones you love.' },
  { icon: Banknote, title: 'Track your earnings', desc: 'See gross, net, and payout status in real time.' },
  { icon: ClipboardList, title: 'Manage credentials', desc: 'Upload, renew, and track every certification.' },
];

const steps = ['Create a profile', 'Upload credentials', 'Set availability', 'Find and claim shifts', 'Clock in and track time', 'Get paid securely'];

export default function ForCaregivers() {
  return (
    <div className="min-h-screen bg-[#FFF9F2]">
      <header className="sticky top-0 z-40 bg-[#FFF9F2]/90 backdrop-blur-md border-b border-[#E6E8EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 md:h-24 flex items-center justify-between">
          <Link to="/"><ZeypointLogo variant="full" /></Link>
          <Link to="/register" className="px-4 py-2 text-sm font-semibold text-white bg-[#0288D1] hover:bg-[#4FC3F7] rounded-lg transition-colors">Get Started</Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-[#0288D1]/10 rounded-full blur-3xl" />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-[#E6E8EF] rounded-full text-xs font-semibold text-[#0288D1] mb-6">
            For Healthcare Professionals
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#172033] leading-tight">Your skills. Your schedule. Your terms.</h1>
          <p className="mt-5 text-lg text-[#667085] max-w-2xl mx-auto">Find flexible healthcare shifts that fit your life. Pick up work when you want, track your hours, and get paid securely.</p>
          <Link to="/register" className="mt-7 inline-flex items-center gap-2 px-6 py-3.5 bg-[#0288D1] hover:bg-[#4FC3F7] text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all">
            Join as a Caregiver <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <div className="grid sm:grid-cols-2 gap-5">
          {perks.map(p => {
            const Icon = p.icon;
            return (
              <div key={p.title} className="bg-white rounded-2xl border border-[#E6E8EF] p-6 zey-shadow-soft">
                <div className="w-11 h-11 rounded-xl bg-[#0288D1]/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#0288D1]" />
                </div>
                <h3 className="font-bold text-[#172033]">{p.title}</h3>
                <p className="mt-1.5 text-sm text-[#667085]">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-[#172033] text-center mb-8">Getting started is simple</h2>
          <div className="space-y-4">
            {steps.map((s, i) => (
              <div key={s} className="flex items-center gap-4 bg-[#FFF9F2] rounded-xl p-4 border border-[#E6E8EF]">
                <span className="flex items-center justify-center w-9 h-9 rounded-full bg-[#0288D1] text-white font-bold text-sm shrink-0">{i + 1}</span>
                <span className="font-medium text-[#172033]">{s}</span>
                <CheckCircle2 className="w-5 h-5 text-[#159447] ml-auto" />
              </div>
            ))}
          </div>
          <div className="mt-8 flex items-center gap-2 p-4 bg-purple-50 rounded-xl text-sm text-[#2E1A47]">
            <ShieldCheck className="w-5 h-5 shrink-0" /> All caregivers complete identity verification and credential review before working their first shift.
          </div>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-[#172033]">Ready to find your next shift?</h2>
        <Link to="/register" className="mt-6 inline-flex items-center gap-2 px-6 py-3.5 bg-[#2E1A47] hover:bg-[#5A2AA8] text-white font-semibold rounded-xl shadow-lg transition-colors">
          Create your profile <ArrowRight className="w-5 h-5" />
        </Link>
      </section>

      <footer className="bg-[#2E1A47] text-white/60 py-8 text-center text-sm">
        <p>© 2026 ZEYPOINT. Care You Can Trust.</p>
      </footer>
    </div>
  );
}