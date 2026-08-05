import React from 'react';
import { Link } from 'react-router-dom';
import { Search, CalendarCheck, ShieldCheck, Banknote, MessageSquare, ClipboardList, ArrowRight, Stethoscope, Building2, Heart, CheckCircle2, Star, ChevronDown } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import GetStartedMenu from '@/components/zeypoint/GetStartedMenu';

const benefits = [
  { icon: CalendarCheck, title: 'Flexible Staffing', desc: 'Choose where, when, and how often you work.' },
  { icon: ShieldCheck, title: 'Verified Professionals', desc: 'Every caregiver is credential-checked.' },
  { icon: Search, title: 'Transparent Shifts', desc: 'See pay, hours, and requirements upfront.' },
  { icon: Banknote, title: 'Secure Payments', desc: 'Reliable, on-time payouts you can track.' },
  { icon: MessageSquare, title: 'Real-time Messaging', desc: 'Coordinate directly with your team.' },
  { icon: ClipboardList, title: 'Compliance Tracking', desc: 'Credentials and training, all in one place.' },
];

const caregiverSteps = ['Create a profile', 'Upload credentials', 'Set availability', 'Find shifts', 'Work and track time', 'Receive payment'];
const facilitySteps = ['Register organization', 'Complete verification', 'Post shifts', 'Review applicants', 'Confirm time', 'Pay invoices'];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F2F8FD]">
      {/* Nav */}
      <header className="sticky top-0 z-40 bg-[#F2F8FD]/90 backdrop-blur-md border-b border-[#E6E8EF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 md:h-24 flex items-center justify-between">
          <ZeypointLogo variant="full" to="/" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#667085]">
            <Link to="/for-caregivers" className="hover:text-[#2E1A47] transition-colors">For Caregivers</Link>
            <Link to="/for-facilities" className="hover:text-[#2E1A47] transition-colors">For Facilities</Link>
            <Link to="/find-care" className="hover:text-[#2E1A47] transition-colors">Find Care</Link>
            <Link to="/rewards" className="hover:text-[#2E1A47] transition-colors">Rewards</Link>
            <Link to="/founding-community" className="hover:text-[#2E1A47] transition-colors">Founding Community</Link>
            <a href="#how" className="hover:text-[#2E1A47] transition-colors">How It Works</a>
            <a href="#safety" className="hover:text-[#2E1A47] transition-colors">Safety</a>
          </nav>
          <GetStartedMenu />
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 zey-gradient-hero opacity-[0.04]" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#0288D1]/10 rounded-full blur-3xl" />
        <div className="absolute top-40 -left-24 w-80 h-80 bg-[#2E1A47]/10 rounded-full blur-3xl" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/70 border border-[#E6E8EF] rounded-full text-xs font-semibold text-[#2E1A47] mb-4">
            <Heart className="w-3.5 h-3.5 text-[#0288D1]" /> Care You Can Trust
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#172033] leading-[1.1] max-w-4xl mx-auto">
            Care. Connect. <span className="text-[#0288D1]">Change Lives.</span>
          </h1>
          <p className="mt-4 text-base text-[#667085] max-w-2xl mx-auto leading-relaxed">
            ZEYPOINT connects qualified healthcare professionals with facilities that need dependable staffing support.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link to="/browse-shifts" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0288D1] hover:bg-[#5BC4F0] text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all hover:scale-[1.02]">
              <Search className="w-4 h-4" /> Find Shifts
            </Link>
            <Link to="/find-care" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E1A47] hover:bg-[#5A2AA8] text-white font-semibold rounded-xl shadow-lg shadow-purple-200 transition-all hover:scale-[1.02]">
              <Heart className="w-4 h-4" /> Find Care
            </Link>
            <Link to="/register" className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 bg-[#2E1A47] hover:bg-[#5A2AA8] text-white font-semibold rounded-xl shadow-lg shadow-purple-200 transition-all hover:scale-[1.02]">
              <Building2 className="w-4 h-4" /> Hire Caregivers
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-gray-50 text-[#2E1A47] font-semibold rounded-xl border border-[#E6E8EF] transition-colors">
              Sign In <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Audience selection */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid md:grid-cols-2 gap-5">
          <AudienceCard
            icon={Stethoscope}
            accent="orange"
            title="I'm a Caregiver"
            points={['Find flexible shifts', 'Choose where and when you work', 'Track credentials', 'Manage earnings']}
            cta="Join as Caregiver"
            href="/register"
          />
          <div className="hidden md:block">
            <AudienceCard
              icon={Building2}
              accent="purple"
              title="I Represent a Facility"
              points={['Post staffing needs', 'Review qualified professionals', 'Manage schedules', 'Approve time and invoices']}
              cta="Join as Facility"
              href="/register"
            />
          </div>
        </div>
      </section>

      {/* Benefits — collapsed dropdown */}
      <section className="bg-white py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <details className="group rounded-2xl border border-[#E6E8EF] bg-[#F2F8FD] overflow-hidden">
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none px-5 py-4 select-none">
              <span>
                <span className="block text-lg font-bold text-[#172033]">A marketplace built on trust</span>
                <span className="block text-sm text-[#667085]">Everything you need to find work or fill shifts — secure, transparent, and reliable.</span>
              </span>
              <ChevronDown className="w-5 h-5 text-[#2E1A47] shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="px-5 pb-5 grid sm:grid-cols-2 gap-4">
              {benefits.map(b => {
                const Icon = b.icon;
                return (
                  <div key={b.title} className="p-4 rounded-xl border border-[#E6E8EF] bg-white">
                    <div className="w-9 h-9 rounded-lg bg-[#2E1A47]/10 flex items-center justify-center mb-2.5">
                      <Icon className="w-4 h-4 text-[#2E1A47]" />
                    </div>
                    <h3 className="font-bold text-sm text-[#172033]">{b.title}</h3>
                    <p className="mt-1 text-xs text-[#667085] leading-relaxed">{b.desc}</p>
                  </div>
                );
              })}
            </div>
          </details>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-[#172033]">How ZEYPOINT works</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-8">
          <HowItWorksCard title="For Caregivers" accent="orange" steps={caregiverSteps} />
          <div className="hidden md:block">
            <HowItWorksCard title="For Facilities" accent="purple" steps={facilitySteps} />
          </div>
        </div>
      </section>

      {/* Safety banner */}
      <section id="safety" className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        <div className="rounded-3xl zey-gradient-purple p-8 sm:p-12 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#0288D1]/20 rounded-full blur-3xl" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/15 rounded-full text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4" /> Safety & Trust
            </div>
            <h2 className="text-3xl font-bold max-w-lg">Verified, compliant, and secure — every shift.</h2>
            <p className="mt-4 text-white/80 max-w-lg leading-relaxed">
              Identity verification, credential review, background screening, secure payments, and audit logging protect every side of the marketplace.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#0288D1]" /> Credential verification</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#0288D1]" /> Secure payouts</span>
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-[#0288D1]" /> Role-based access</span>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#2E1A47] text-white/80 py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <ZeypointLogo variant="full" tone="light" to="/" />
              <p className="mt-3 text-sm text-white/60">Care You Can Trust.</p>
            </div>
            <FooterCol title="Platform" links={['For Caregivers', 'For Facilities', 'How It Works', 'Safety & Trust']} />
            <FooterCol title="Company" links={['About ZEYPOINT', 'Help Center', 'Contact', 'Privacy Policy']} />
            <FooterCol title="Legal" links={['Terms of Service', 'Accessibility', 'Cookie Policy', 'Compliance']} />
          </div>
          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-white/50">
            <p>© 2026 ZEYPOINT. All rights reserved.</p>
            <p className="inline-flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-[#0288D1]" /> Sample demonstration data</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function AudienceCard({ icon: Icon, accent, title, points, cta, href }) {
  const isOrange = accent === 'orange';
  return (
    <div className="bg-white rounded-3xl border border-[#E6E8EF] p-6 zey-shadow-card hover:-translate-y-1 transition-transform">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${isOrange ? 'bg-[#0288D1]/10' : 'bg-[#2E1A47]/10'}`}>
        <Icon className={`w-6 h-6 ${isOrange ? 'text-[#0288D1]' : 'text-[#2E1A47]'}`} />
      </div>
      <h3 className="text-xl font-bold text-[#172033]">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {points.map(p => (
          <li key={p} className="flex items-center gap-2.5 text-sm text-[#667085]">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${isOrange ? 'text-[#0288D1]' : 'text-[#2E1A47]'}`} /> {p}
          </li>
        ))}
      </ul>
      <Link to={href} className={`mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white transition-colors ${isOrange ? 'bg-[#0288D1] hover:bg-[#5BC4F0]' : 'bg-[#2E1A47] hover:bg-[#5A2AA8]'}`}>
        {cta} <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}

function HowItWorksCard({ title, accent, steps }) {
  const isOrange = accent === 'orange';
  return (
    <div className="bg-white rounded-3xl border border-[#E6E8EF] p-8 zey-shadow-card">
      <h3 className={`text-lg font-bold ${isOrange ? 'text-[#0288D1]' : 'text-[#2E1A47]'}`}>{title}</h3>
      <ol className="mt-5 space-y-4">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-4">
            <span className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold shrink-0 ${isOrange ? 'bg-[#0288D1]/10 text-[#0288D1]' : 'bg-[#2E1A47]/10 text-[#2E1A47]'}`}>
              {i + 1}
            </span>
            <span className="text-[#172033] font-medium">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function FooterCol({ title, links }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-white mb-3">{title}</h4>
      <ul className="space-y-2">
        {links.map(l => (
          <li key={l}><Link to="/login" className="text-sm text-white/60 hover:text-white transition-colors">{l}</Link></li>
        ))}
      </ul>
    </div>
  );
}