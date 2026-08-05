import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { ArrowLeft, MapPin, ShieldCheck, Heart, MessageCircle, Check, ChevronRight, Navigation, Ban, AlertTriangle, Clock } from 'lucide-react';
import ShiftCheckInFlow from '@/components/zeypoint/ShiftCheckInFlow';
import DirectionsButton from '@/components/zeypoint/DirectionsButton';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

export default function ShiftDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [shift, setShift] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [applying, setApplying] = useState(false);
  const [user, setUser] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [activeTimesheet, setActiveTimesheet] = useState(null);
  const [showDropDialog, setShowDropDialog] = useState(false);
  const [dropReason, setDropReason] = useState('');
  const [dropAcknowledged, setDropAcknowledged] = useState(false);
  const [dropping, setDropping] = useState(false);

  useEffect(() => {
    api.auth.me().then(setUser).catch(() => {});
    api.entities.Shift.get(id)
      .then(s => { if (s) setShift(s); else throw new Error(); })
      .catch(() => setShift(DEMO_SHIFTS.find(s => s.id === id) || DEMO_SHIFTS[0]))
      .finally(() => setLoading(false));
  }, [id]);

  // Load this caregiver's assignment + any active timesheet for this shift
  useEffect(() => {
    if (!user?.id || !shift?.id) return;
    (async () => {
      try {
        const apps = await api.entities.ShiftApplication.filter({ shift_id: shift.id, caregiver_id: user.id });
        const mine = (apps || []).find(a => a.application_status === 'assigned') || (apps || [])[0] || null;
        setAssignment(mine);
        setApplied(!!(apps || []).length);
        if (mine) {
          const ts = await api.entities.Timesheet.filter({ shift_id: shift.id, caregiver_id: user.id });
          const active = (ts || []).find(t => t.status === 'clocked_in') || null;
          setActiveTimesheet(active);
        }
      } catch {}
    })();
  }, [user?.id, shift?.id]);

  async function handleApply() {
    setApplying(true);
    await api.entities.ShiftApplication.create({
      shift_id: shift.id,
      caregiver_id: user?.id || 'current',
      caregiver_name: user?.full_name || 'You',
      facility_id: shift.facility_id || '',
      facility_name: shift.facility_name,
      position: shift.position,
      shift_date: shift.date,
      application_status: shift.instant_claim ? 'assigned' : 'applied',
      applied_at: new Date().toISOString(),
    }).catch(() => {});
    setApplied(true);
    setApplying(false);
    if (shift.instant_claim) {
      try {
        const apps = await api.entities.ShiftApplication.filter({ shift_id: shift.id, caregiver_id: user.id });
        setAssignment((apps || []).find(a => a.application_status === 'assigned') || (apps || [])[0] || null);
      } catch {}
    }
  }

  async function handleReady() {
    if (!assignment) return;
    const updated = await api.entities.ShiftApplication.update(assignment.id, {
      ready_confirmed: true,
      ready_confirmed_at: new Date().toISOString(),
    });
    setAssignment({ ...assignment, ready_confirmed: true, ready_confirmed_at: updated?.ready_confirmed_at || new Date().toISOString() });
  }

  async function handleClockIn(coords) {
    const nowIso = new Date().toISOString();
    const payload = {
      shift_id: shift.id,
      caregiver_id: user?.id || 'current',
      caregiver_name: user?.full_name || 'You',
      facility_id: shift.facility_id || '',
      facility_name: shift.facility_name,
      position: shift.position,
      shift_date: shift.date,
      scheduled_start: shift.start_time || '',
      scheduled_end: shift.end_time || '',
      clock_in_time: nowIso,
      clock_out_time: null,
      status: 'clocked_in',
      hourly_rate: shift.hourly_rate || 25,
      break_minutes: shift.break_minutes || 30,
      gross_pay: 0,
      net_pay: 0,
      clock_in_lat: coords?.lat,
      clock_in_lng: coords?.lng,
    };
    const created = await api.entities.Timesheet.create(payload);
    setActiveTimesheet(created);
  }

  async function handleClockOut() {
    if (!activeTimesheet) return;
    const nowIso = new Date().toISOString();
    const clockIn = new Date(activeTimesheet.clock_in_time);
    const hoursWorked = Math.max(0, (Date.now() - clockIn.getTime()) / 3600000);
    const breakMin = activeTimesheet.break_minutes || 30;
    const netHours = Math.max(0, hoursWorked - breakMin / 60);
    const rate = activeTimesheet.hourly_rate || shift.hourly_rate || 25;
    const gross = +(netHours * rate).toFixed(2);
    const net = +(gross * 0.88).toFixed(2);
    await api.entities.Timesheet.update(activeTimesheet.id, {
      clock_out_time: nowIso,
      hours_worked: +netHours.toFixed(2),
      gross_pay: gross,
      net_pay: net,
      status: 'completed',
    });
    setActiveTimesheet(null);
    toast({ title: 'Shift completed', description: `${netHours.toFixed(1)}h · $${net.toFixed(0)} net pay.` });
    navigate('/app/my-shifts');
  }

  // --- Emergency drop logic (2-hour rule) ---
  function parseShiftStart(s) {
    const dateStr = s?.date || '';
    const timeStr = (s?.start_time || '').trim();
    let base = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T00:00:00`) : new Date(dateStr);
    if (isNaN(base.getTime())) base = new Date();
    const up = timeStr.toUpperCase();
    const ampm = up.includes('AM') ? 'AM' : up.includes('PM') ? 'PM' : null;
    const [h, m] = up.replace(/AM|PM/, '').trim().split(':').map(x => parseInt(x, 10));
    let hours = isNaN(h) ? 0 : h;
    let minutes = isNaN(m) ? 0 : m;
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    base.setHours(hours, minutes, 0, 0);
    return base;
  }
  function hoursBeforeStart(s) {
    return (parseShiftStart(s).getTime() - Date.now()) / 3600000;
  }
  function formatHrs(h) {
    if (h <= 0) return 'less than an hour';
    if (h < 1) return `${Math.round(h * 60)} minutes`;
    const hrs = Math.floor(h); const mins = Math.round((h - hrs) * 60);
    return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
  }

  async function handleDropShift() {
    if (!assignment || !user) return;
    const hrs = hoursBeforeStart(shift);
    const late = hrs < 2;
    if (late && !dropAcknowledged) return;
    setDropping(true);
    try {
      await api.entities.Cancellation.create({
        shift_id: shift.id,
        assignment_id: assignment.id,
        cancelled_by_type: 'caregiver',
        cancelled_by_id: user.id,
        reason: dropReason.trim() || (late ? 'Late emergency drop' : 'Emergency drop'),
        cancelled_at: new Date().toISOString(),
        hours_before_start: +hrs.toFixed(2),
        penalty_applied: late,
      });
      await api.entities.ShiftApplication.update(assignment.id, { application_status: 'withdrawn' });
      try { await api.entities.Shift.update(shift.id, { status: 'cancelled_by_caregiver' }); } catch {}
      setAssignment(null);
      setApplied(false);
      setShowDropDialog(false);
      if (late) {
        toast({ title: 'Shift dropped — late cancellation', description: 'A 7-day suspension or block may be applied to your account. We take service commitments seriously.' });
      } else {
        toast({ title: 'Shift dropped', description: 'Your emergency cancellation was recorded. No penalty applies.' });
      }
      navigate('/app/my-shifts');
    } catch (e) {
      toast({ title: 'Could not drop shift', description: 'Please try again or contact support.' });
    } finally {
      setDropping(false);
    }
  }

  if (loading) return <div className="p-4"><div className="h-64 bg-gray-100 rounded-2xl animate-pulse" /></div>;
  if (!shift) return <div className="p-4 text-gray-500">Shift not found.</div>;

  const net = shift.worker_estimated_pay || (shift.hourly_rate * (shift.duration_hours || 8) * 0.88).toFixed(0);
  const hrsBeforeStart = hoursBeforeStart(shift);
  const isLateDrop = hrsBeforeStart < 2;

  return (
    <div className="bg-white min-h-screen pb-24">
      {/* Orange header */}
      <div className="bg-[#0288D1] px-4 pt-4 pb-4">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>
          <ZeypointLogo to="/app" size={26} />
          <button onClick={() => setSaved(!saved)} className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
            <Heart className={`w-5 h-5 text-white ${saved ? 'fill-white' : ''}`} />
          </button>
        </div>
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Shift Details</h1>

        {/* Facility card */}
        <div className="border border-gray-200 rounded-2xl p-4 mb-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-purple-100 flex items-center justify-center">
              <svg className="w-7 h-7 text-[#2E1A47]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-bold text-gray-900">{shift.facility_name}</p>
                <span className="bg-[#2E1A47] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{shift.position}</span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                <span className="text-[#29B6F6] text-xs">★</span>
                <span className="text-sm font-bold text-gray-800">4.8</span>
                <span className="text-xs text-gray-400">(128 reviews)</span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                <MapPin className="w-3 h-3" /> {shift.city || 'Atlanta'}, {shift.state || 'GA'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
        </div>

        {/* Details list */}
        <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-sm mb-4">
          <DetailRow icon="📅" label="Date" value={shift.date || 'Tue, Jul 22, 2026'} />
          <DetailRow icon="🕐" label="Time" value={`${shift.start_time} – ${shift.end_time} (${shift.duration_hours || 8}h)`} tag="Day Shift" />
          <DetailRow icon="💰" label="Pay" value={`$${net}.00 / shift net`} valueColor="text-[#0288D1]" />
          <DetailRow icon="👥" label="Patient Ratio" value="1:4" />
          <DetailRow icon="🗺" label="Address" value={shift.address || '123 Peachtree St NE, Atlanta, GA 30303'} action={
            <DirectionsButton
              address={shift.address ? `${shift.address}, ${shift.city || ''} ${shift.state || ''}`.trim() : `${shift.facility_name}, ${shift.city || 'Atlanta'}, ${shift.state || 'GA'}`}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2E1A47] text-white text-xs font-semibold"
              label="Directions"
            />
          } />
        </div>

        {/* Description */}
        {shift.responsibilities && (
          <div className="border border-gray-200 rounded-2xl p-4 mb-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-sm">📋</span>
              <p className="font-bold text-[#2E1A47] text-sm">Shift Description</p>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">{shift.responsibilities}</p>
          </div>
        )}

        {/* Requirements */}
        {shift.requirements && shift.requirements.length > 0 && (
          <div className="border border-gray-200 rounded-2xl p-4 mb-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-sm">✅</span>
              <p className="font-bold text-[#2E1A47] text-sm">Requirements</p>
            </div>
            <ul className="space-y-1.5">
              {shift.requirements.map(r => (
                <li key={r} className="flex items-center gap-2 text-sm text-gray-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2E1A47] shrink-0" /> {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Secure pay banner */}
        <div className="border border-gray-200 rounded-2xl p-4 mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center">🛡</span>
            <div>
              <p className="text-sm font-bold text-gray-900">ZeyPoint Secure Pay</p>
              <p className="text-xs text-gray-500">Your payment is protected and processed securely.</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs text-[#159447] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Facility
          </div>
        </div>

        {/* Check-in flow for assigned shifts */}
        {assignment && (
          <div className="mb-4">
            <ShiftCheckInFlow
              shift={shift}
              assignment={assignment}
              activeTimesheet={activeTimesheet}
              onReady={handleReady}
              onClockIn={handleClockIn}
              onClockOut={handleClockOut}
            />
            {assignment.application_status === 'assigned' && !activeTimesheet && hrsBeforeStart > 0 && (
              <button
                onClick={() => { setDropReason(''); setDropAcknowledged(false); setShowDropDialog(true); }}
                className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 border border-red-200 text-red-600 text-sm font-semibold rounded-xl hover:bg-red-50"
              >
                <Ban className="w-4 h-4" /> Drop shift due to emergency
              </button>
            )}
          </div>
        )}
      </div>

      <Dialog open={showDropDialog} onOpenChange={setShowDropDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#2E1A47]">
              <Ban className="w-5 h-5 text-red-600" /> Drop this shift?
            </DialogTitle>
          </DialogHeader>
          {isLateDrop ? (
            <div className="space-y-3">
              <div className="flex gap-2 rounded-xl bg-red-50 border border-red-200 p-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <div className="text-sm text-red-700">
                  <p className="font-bold">Less than 2 hours before start — late drop.</p>
                  <p className="mt-1">Dropping now may result in your account being <b>suspended or blocked for 7 days</b>. We take our agencies and service commitments very seriously.</p>
                </div>
              </div>
              <div className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Shift starts in {formatHrs(hrsBeforeStart)}.</div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Reason (emergency)</label>
                <Textarea value={dropReason} onChange={e => setDropReason(e.target.value)} placeholder="Describe the emergency..." className="mt-1" rows={3} />
              </div>
              <label className="flex items-start gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={dropAcknowledged} onChange={e => setDropAcknowledged(e.target.checked)} className="mt-0.5 w-4 h-4" />
                I understand my account may be suspended or blocked for 7 days.
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">You can drop this shift due to an emergency. Since it's more than 2 hours before the start, <b>no penalty applies</b>.</p>
              <div className="text-xs text-gray-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Shift starts in {formatHrs(hrsBeforeStart)}.</div>
              <div>
                <label className="text-sm font-semibold text-gray-700">Reason (emergency)</label>
                <Textarea value={dropReason} onChange={e => setDropReason(e.target.value)} placeholder="Describe the emergency..." className="mt-1" rows={3} />
              </div>
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <button onClick={() => setShowDropDialog(false)} className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold">Cancel</button>
            <button
              onClick={handleDropShift}
              disabled={dropping || (isLateDrop && !dropAcknowledged)}
              className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              {dropping ? 'Dropping...' : isLateDrop ? 'Drop shift (late)' : 'Drop shift'}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sticky bottom buttons */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-gray-200 px-4 py-3 flex gap-3">
        <button
          onClick={() => navigate('/app/messages')}
          className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border-2 border-[#2E1A47] text-[#2E1A47] text-sm font-bold rounded-xl"
        >
          <MessageCircle className="w-4 h-4" /> CONTACT FACILITY
        </button>
        {assignment && assignment.application_status === 'assigned' ? (
          <div className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-50 text-[#159447] text-sm font-bold rounded-xl">
            <Check className="w-4 h-4" /> Assigned
          </div>
        ) : applied ? (
          <div className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-50 text-[#159447] text-sm font-bold rounded-xl">
            <Check className="w-4 h-4" /> Applied!
          </div>
        ) : (
          <button
            onClick={handleApply}
            disabled={applying}
            className="flex-1 flex items-center justify-center py-3 bg-[#0288D1] text-white text-sm font-bold rounded-xl disabled:opacity-60"
          >
            {applying ? 'Processing...' : "I'M INTERESTED"}
          </button>
        )}
      </div>
    </div>
  );
}

function DetailRow({ icon, label, value, valueColor, tag, action }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 last:border-0">
      <span className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-sm shrink-0">{icon}</span>
      <div className="flex-1">
        <p className="text-xs font-bold text-[#2E1A47]">{label}</p>
        <p className={`text-sm ${valueColor || 'text-gray-800'}`}>{value}</p>
      </div>
      {tag && <span className="text-[10px] bg-green-100 text-[#159447] font-semibold px-2 py-0.5 rounded-full">{tag}</span>}
      {action}
    </div>
  );
}

const DEMO_SHIFTS = [
  { id: 'd1', facility_name: 'Sunrise Home Care', city: 'Atlanta', state: 'GA', position: 'CNA', start_time: '7:00 AM', end_time: '3:00 PM', duration_hours: 8, hourly_rate: 22.5, worker_estimated_pay: 180, date: 'Tue, Jul 22, 2026', requirements: ['Active CNA License', '6 months experience preferred', 'Reliable and compassionate', 'Strong communication skills'], responsibilities: 'Provide quality care and support to residents with daily living activities. Assist with personal care, meal preparation, and mobility as needed.', address: '123 Peachtree St NE, Atlanta, GA 30303', shift_type: 'Day', status: 'published' },
  { id: 'd2', facility_name: 'Bright Path Care', city: 'Decatur', state: 'GA', position: 'CNA', start_time: '8:00 AM', end_time: '4:00 PM', duration_hours: 8, hourly_rate: 20, worker_estimated_pay: 160, date: 'Wed, Jul 23, 2026', requirements: ['Active CNA License', 'BLS Certification'], responsibilities: 'Assist residents with daily living activities and provide compassionate care.', shift_type: 'Day', status: 'published' },
];