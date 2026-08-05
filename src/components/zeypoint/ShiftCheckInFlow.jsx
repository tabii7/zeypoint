import React, { useState } from 'react';
import { CheckCircle2, MapPin, LogIn, LogOut, Navigation, Clock, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

const READY_WINDOW_HOURS = 2;
const ON_SITE_RADIUS_MILES = 0.5;

// Parse a shift date + start_time into a Date. Handles "07:00", "7:00 AM", "19:00" styles.
export function parseShiftStart(dateStr, timeStr) {
  if (!dateStr) return null;
  let t = (timeStr || '').trim();
  if (!t) return null;
  let meridiem = '';
  const m = t.match(/(AM|PM)/i);
  if (m) { meridiem = m[1].toUpperCase(); t = t.replace(/(AM|PM)/i, '').trim(); }
  const [hStr, mnStr] = t.split(':');
  let h = parseInt(hStr, 10);
  const mn = parseInt(mnStr || '0', 10);
  if (meridiem === 'PM' && h < 12) h += 12;
  if (meridiem === 'AM' && h === 12) h = 0;
  const d = new Date(dateStr + 'T00:00:00');
  d.setHours(h, mn, 0, 0);
  return d;
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const R = 3958.8;
  const toRad = x => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function getPosition() {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  });
}

function fmtCountdown(ms) {
  if (ms <= 0) return 'now';
  const mins = Math.ceil(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Full ready-to-go + clock-in flow for an assigned shift.
 * Props: shift, assignment, activeTimesheet, onReady, onClockIn(coords), onClockOut
 */
export default function ShiftCheckInFlow({ shift, assignment, activeTimesheet, onReady, onClockIn, onClockOut }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState('');
  const [geo, setGeo] = useState(null);
  const [farAway, setFarAway] = useState(null); // {miles} | null

  const start = parseShiftStart(shift?.date, shift?.start_time);
  const now = Date.now();
  const readyAt = start ? start.getTime() - READY_WINDOW_HOURS * 3600000 : 0;
  const canReady = now >= readyAt;
  const readyIn = readyAt - now;

  const ready = !!assignment?.ready_confirmed;
  const clocked = !!activeTimesheet && activeTimesheet.status === 'clocked_in';
  const hasCoords = typeof shift?.latitude === 'number' && typeof shift?.longitude === 'number';

  async function handleReady() {
    setBusy('ready');
    try {
      await onReady();
      toast({ title: 'You are ready to go', description: 'Thanks for confirming. See you at the facility.' });
    } catch (e) {
      toast({ title: 'Could not confirm', description: e.message, variant: 'destructive' });
    } finally {
      setBusy('');
    }
  }

  async function handleClockIn() {
    setBusy('geo');
    const pos = await getPosition();
    setGeo(pos);
    if (hasCoords && pos) {
      const dist = haversineMiles(pos.lat, pos.lng, shift.latitude, shift.longitude);
      if (dist > ON_SITE_RADIUS_MILES) {
        setFarAway({ miles: dist });
        setBusy('');
        return;
      }
    }
    proceedClockIn(pos);
  }

  async function proceedClockIn(pos) {
    setBusy('clocking');
    try {
      await onClockIn(pos);
      toast({ title: 'Clocked in', description: pos ? 'Location verified at facility.' : 'Clocked in.' });
    } catch (e) {
      toast({ title: 'Clock-in failed', description: e.message, variant: 'destructive' });
    } finally {
      setBusy('');
      setFarAway(null);
    }
  }

  // Already clocked in → show live status + clock out
  if (clocked) {
    const ci = activeTimesheet.clock_in_time ? new Date(activeTimesheet.clock_in_time) : null;
    return (
      <div className="border border-[#2E1A47]/20 rounded-2xl p-4 bg-gradient-to-br from-[#2E1A47] to-[#5A2AA8] text-white">
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full bg-green-400 animate-pulse" />
          <p className="font-bold text-sm">Clocked In</p>
        </div>
        <p className="text-white/90 text-sm font-semibold">{activeTimesheet.facility_name}</p>
        <p className="text-white/60 text-xs mt-0.5">{activeTimesheet.position}</p>
        {ci && (
          <div className="flex items-center gap-1 text-white/70 text-xs mt-1">
            <LogIn className="w-3 h-3" /> Started {ci.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </div>
        )}
        <button
          onClick={onClockOut}
          className="w-full mt-3 flex items-center justify-center gap-2 py-2.5 bg-white text-[#2E1A47] text-sm font-bold rounded-xl"
        >
          <LogOut className="w-4 h-4" /> Clock Out
        </button>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-2xl p-4 bg-white">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-9 h-9 rounded-xl bg-[#2E1A47]/10 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-[#2E1A47]" />
        </div>
        <div>
          <p className="font-bold text-sm text-gray-900">Shift Check-In</p>
          <p className="text-xs text-gray-500">Confirm you are ready, then clock in on arrival.</p>
        </div>
      </div>

      {/* Step 1: Ready to go */}
      <Step
        done={ready}
        label="Confirm you are ready to go"
        sub={
          ready
            ? `Confirmed${assignment?.ready_confirmed_at ? ' · ' + new Date(assignment.ready_confirmed_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''}`
            : canReady
              ? 'Available now — confirm within 2 hours of start.'
              : `Available 2 hours before your shift (in ${fmtCountdown(readyIn)}).`
        }
      >
        {!ready && (
          <button
            onClick={handleReady}
            disabled={!canReady || busy === 'ready'}
            className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: '#0288D1' }}
          >
            {busy === 'ready' ? <><Loader2 className="w-4 h-4 animate-spin" /> Confirming…</> : <><CheckCircle2 className="w-4 h-4" /> I'm Ready to Go</>}
          </button>
        )}
      </Step>

      {/* Step 2: Clock in at location */}
      <div className={'mt-3 ' + (ready ? '' : 'opacity-50 pointer-events-none')}>
        <div className="flex items-start gap-2">
          <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${ready ? 'bg-[#2E1A47] text-white' : 'bg-gray-200 text-gray-400'}`}>
            <LogIn className="w-3.5 h-3.5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900">Clock in at the facility</p>
            <p className="text-xs text-gray-500">
              {ready ? 'Tap below when you arrive. We will verify your location.' : 'Confirm readiness first.'}
            </p>
          </div>
        </div>

        {ready && !farAway && (
          <button
            onClick={handleClockIn}
            disabled={!!busy}
            className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white disabled:opacity-60"
            style={{ backgroundColor: '#2E1A47' }}
          >
            {busy === 'geo' ? <><Loader2 className="w-4 h-4 animate-spin" /> Getting your location…</>
              : busy === 'clocking' ? <><Loader2 className="w-4 h-4 animate-spin" /> Clocking in…</>
              : <><MapPin className="w-4 h-4" /> Clock In at Location</>}
          </button>
        )}

        {farAway && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <p className="text-sm font-semibold text-amber-800">You are {farAway.miles.toFixed(1)} mi from the facility</p>
            </div>
            <p className="text-xs text-amber-700 mb-2">Clock in anyway if you have arrived but GPS is off. Your location will be recorded.</p>
            <div className="flex gap-2">
              <button onClick={() => proceedClockIn(geo)} className="flex-1 py-2 rounded-lg bg-[#2E1A47] text-white text-sm font-bold">Clock In Anyway</button>
              <button onClick={() => setFarAway(null)} className="px-3 py-2 rounded-lg bg-white border border-gray-200 text-sm font-semibold text-gray-600">Cancel</button>
            </div>
          </div>
        )}

        {ready && (
          <p className="mt-2 flex items-center gap-1 text-[10px] text-gray-400">
            <Navigation className="w-3 h-3" />
            {shift?.address ? `${shift.address}, ` : ''}{shift?.city || ''}{shift?.city ? ', ' : ''}{shift?.state || ''}
          </p>
        )}
      </div>
    </div>
  );
}

function Step({ done, label, sub, children }) {
  return (
    <div className="flex items-start gap-2">
      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${done ? 'bg-[#159447] text-white' : 'bg-gray-200 text-gray-400'}`}>
        {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
      </div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{sub}</p>
        {children}
      </div>
    </div>
  );
}