import { Router } from 'express';
import { entities } from '../lib/entities.js';
import { evaluateCandidate, DEFAULT_WEIGHTS } from '../functions/matchingEngine.js';

const router = Router();

function groupBy(arr, key) {
  const out = {};
  for (const item of arr || []) {
    const k = item?.[key];
    if (!k) continue;
    (out[k] ||= []).push(item);
  }
  return out;
}

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

async function runMatching(payload = {}) {
  const shiftId = payload.shift_id;
  let shifts = [];
  if (shiftId) {
    const s = await entities.get('Shift', shiftId).catch(() => null);
    if (s) shifts = [s];
  } else {
    shifts = await entities.filter(
      'Shift',
      { status: { $in: ['published', 'accepting_applications', 'partially_filled'] } },
      '-date',
      60
    );
  }
  if (!shifts.length) return { ok: true, shifts: 0, results: [], notified: 0 };

  let weights = DEFAULT_WEIGHTS;
  const wRecs = await entities.filter('MatchWeight', { is_active: true }, '-created_date', 1);
  if (wRecs?.[0]) {
    weights = Object.fromEntries(
      Object.keys(DEFAULT_WEIGHTS).map((k) => [k, num(wRecs[0][k], DEFAULT_WEIGHTS[k])])
    );
  }

  const profiles = await entities.filter('CaregiverProfile', { active: true }, '-created_date', 300);
  const allCreds = await entities.filter('CaregiverCredential', {}, '-created_date', 600);
  const allAvail = await entities.filter('CaregiverAvailability', {}, '-created_date', 600);
  const allFavs = await entities.filter('FavoriteCaregiver', {}, '-created_date', 600);
  const allAssign = await entities.filter('ShiftAssignment', {}, '-created_date', 600);
  const allCxl = await entities.filter('Cancellation', {}, '-created_date', 500);
  const allApps = await entities.filter('ShiftApplication', {}, '-created_date', 500);
  const allAtt = await entities.filter('AttendanceEvent', {}, '-created_date', 1000);
  const allTs = await entities.filter('Timesheet', {}, '-shift_date', 500);

  const credsByUser = groupBy(allCreds, 'caregiver_user_id');
  const availByUser = groupBy(allAvail, 'caregiver_user_id');
  const assignByUser = groupBy(allAssign, 'caregiver_user_id');
  const cxlByUser = groupBy(allCxl, 'cancelled_by_id');
  const appsByUser = groupBy(allApps, 'caregiver_id');
  const attByUser = groupBy(allAtt, 'caregiver_user_id');
  const tsByUser = groupBy(allTs, 'caregiver_id');
  const favsByOrg = groupBy(allFavs, 'organization_id');

  const results = [];
  for (const shift of shifts) {
    const facility = shift.facility_id
      ? await entities.get('Facility', shift.facility_id).catch(() => null)
      : null;
    for (const profile of profiles) {
      const userId = profile.user_id;
      const evaluated = evaluateCandidate({
        shift,
        profile,
        credentials: credsByUser[userId] || [],
        availability: availByUser[userId] || [],
        facility,
        weights,
        assignments: assignByUser[userId] || [],
        cancellations: cxlByUser[userId] || [],
        applications: appsByUser[userId] || [],
        attendance: attByUser[userId] || [],
        timesheets: tsByUser[userId] || [],
        favorites: favsByOrg[shift.organization_id || shift.facility_id] || [],
      });
      if (!evaluated) continue;
      const record = await entities.create('MatchResult', {
        shift_id: shift.id,
        caregiver_user_id: userId,
        caregiver_name: [profile.first_name, profile.last_name].filter(Boolean).join(' '),
        score: evaluated.score,
        classification: evaluated.classification,
        explanation: evaluated.explanation,
        eligible: evaluated.eligible,
        factors: evaluated.factors,
      });
      results.push(record);
    }
  }
  return { ok: true, shifts: shifts.length, results, notified: 0 };
}

const handlers = {
  async runMatching(body) {
    return runMatching(body);
  },
  async getShiftCandidates(body) {
    return runMatching({ shift_id: body?.shift_id });
  },
  async submitCareRequest(body) {
    const created = await entities.create('CareRequest', {
      ...body,
      status: body?.status || 'new',
      submitted_at: new Date().toISOString(),
    });
    return { ok: true, request: created };
  },
  async detectFraudSignals() {
    const signals = await entities.list('FraudSignal', '-created_date', 50);
    return { ok: true, scanned: true, signals };
  },
  async verifyDocument(body) {
    if (body?.document_id) {
      const updated = await entities.update('CaregiverDocument', body.document_id, {
        status: 'verified',
        verified_at: new Date().toISOString(),
        verification_notes: body.notes || 'Auto-verified (local)',
      }).catch(() => null);
      return { ok: true, document: updated };
    }
    return { ok: false, message: 'document_id required' };
  },
  async notifyNewShift(body) {
    return { ok: true, notified: 0, shift_id: body?.shift_id || null };
  },
  async processCredentialReminders() {
    return { ok: true, reminded: 0 };
  },
  async processShiftReminders() {
    return { ok: true, reminded: 0 };
  },
  async escalateCallOff(body) {
    return { ok: true, escalated: true, ...body };
  },
  async dispatchEmergencyStaffing(body) {
    return { ok: true, dispatched: true, ...body };
  },
  async claimEmergencyShift(body) {
    return { ok: true, claimed: true, ...body };
  },
  async discoverAgencies(body) {
    return { ok: true, agencies: [], states: body?.states || [] };
  },
  async sendAgencyIntros(body) {
    return { ok: true, sent: 0, ...body };
  },
};

router.post('/:name', async (req, res) => {
  try {
    const fn = handlers[req.params.name];
    if (!fn) {
      return res.status(404).json({ message: `Unknown function: ${req.params.name}` });
    }
    const result = await fn(req.body || {});
    res.json(result);
  } catch (err) {
    console.error(`function ${req.params.name} failed`, err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
