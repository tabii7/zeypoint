import React, { useState } from 'react';
import { api } from '@/api/apiClient';
import { CalendarPlus, Loader2 } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

function pad(n) { return String(n).padStart(2, '0'); }

function parseTime(t) {
  if (!t) return null;
  let s = String(t).trim().toUpperCase();
  let ampm = '';
  if (s.endsWith('AM') || s.endsWith('PM')) {
    ampm = s.slice(-2);
    s = s.slice(0, -2).trim();
  }
  const parts = s.split(':').map((x) => parseInt(x, 10));
  let h = parts[0];
  const m = parts[1] || 0;
  if (isNaN(h)) return null;
  if (ampm === 'PM' && h < 12) h += 12;
  if (ampm === 'AM' && h === 12) h = 0;
  return { h, m };
}

function fmtIcs(d) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function esc(t) {
  return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export default function SyncToCalendarButton() {
  const [busy, setBusy] = useState(false);

  async function handleSync() {
    setBusy(true);
    try {
      const me = await api.auth.me();
      if (!me?.id) {
        toast({ title: 'Sign in required', description: 'Please sign in to sync your shifts.' });
        return;
      }
      const assignments = await api.entities.ShiftAssignment.filter(
        { caregiver_user_id: me.id, assignment_status: { $in: ['confirmed', 'assigned'] } },
        '-shift_date',
        100
      );
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const upcoming = (assignments || []).filter((a) => {
        const t = parseTime(a.start_time);
        if (!a.shift_date || !t) return false;
        const start = new Date(`${a.shift_date}T${pad(t.h)}:${pad(t.m)}:00`);
        return start >= today;
      });
      if (!upcoming.length) {
        toast({ title: 'No confirmed shifts to sync', description: 'Confirmed shifts will appear here once assigned.' });
        return;
      }
      const stamp = fmtIcs(new Date());
      const events = upcoming.map((a) => {
        const st = parseTime(a.start_time);
        const en = parseTime(a.end_time);
        const start = new Date(`${a.shift_date}T${pad(st.h)}:${pad(st.m)}:00`);
        const end = en ? new Date(`${a.shift_date}T${pad(en.h)}:${pad(en.m)}:00`) : new Date(start.getTime() + 8 * 3600 * 1000);
        const summary = `${a.position || 'Shift'} \u2013 ${a.facility_name || 'ZEYPOINT'}`;
        return [
          'BEGIN:VEVENT',
          `UID:zeypoint-${a.id}@zeypoint`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${fmtIcs(start)}`,
          `DTEND:${fmtIcs(end)}`,
          `SUMMARY:${esc(summary)}`,
          `LOCATION:${esc(a.facility_name || '')}`,
          `DESCRIPTION:${esc(`Confirmed shift as ${a.position || 'caregiver'}.`)}`,
          'END:VEVENT',
        ].join('\r\n');
      }).join('\r\n');
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//ZEYPOINT//Caregiver Shifts//EN',
        'CALSCALE:GREGORIAN',
        events,
        'END:VCALENDAR',
      ].join('\r\n');
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const aEl = document.createElement('a');
      aEl.href = url;
      aEl.download = 'zeypoint-shifts.ics';
      document.body.appendChild(aEl);
      aEl.click();
      document.body.removeChild(aEl);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast({
        title: `Synced ${upcoming.length} shift${upcoming.length !== 1 ? 's' : ''}`,
        description: 'Import the downloaded file into Google Calendar (Settings \u2192 Import & export).',
      });
    } catch (e) {
      toast({ title: 'Could not sync shifts', description: e.message || 'Please try again', variant: 'destructive' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleSync}
      disabled={busy}
      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#2E1A47] text-white text-sm font-semibold disabled:opacity-60"
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarPlus className="w-4 h-4" />}
      {busy ? 'Syncing\u2026' : 'Sync to Google Calendar'}
    </button>
  );
}