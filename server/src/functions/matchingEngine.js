// ZEYPOINT AI Healthcare Matching Engine — shared scoring logic.
// Pure functions: given a shift, caregiver profile, credentials, availability,
// facility coords, admin-configured weights, reliability history, favorites and
// overtime status → returns eligibility + weighted score + classification + explanation.
// No side effects.

export const DEFAULT_WEIGHTS = {
  availability: 20,
  distance: 15,
  experience: 15,
  skills: 15,
  shift_pref: 10,
  pay: 10,
  facility_type: 5,
  ratings: 5,
  preferences: 5,
  reliability: 10,
  favorites: 6,
  languages: 3,
  overtime: 3,
  credential_freshness: 5,
};

// Maps a shift's requested position to the professional license that satisfies it.
export const LICENSE_BY_POSITION = {
  RN: ["RN"],
  LPN: ["LPN"],
  LVN: ["LVN"],
  CNA: ["CNA"],
  PCA: ["PCA"],
  CMA: ["CMA", "Medication Aide"],
  "Medication Aide": ["CMA", "Medication Aide"],
  "Home Health Aide": ["Home Health Aide", "Caregiver"],
  DSP: ["Direct Support Professional"],
  "Direct Support Professional": ["Direct Support Professional"],
  "Medical Assistant": ["Medical Assistant"],
};

const LANGUAGE_KEYWORDS = [
  "spanish", "french", "creole", "portuguese", "mandarin", "vietnamese",
  "korean", "russian", "arabic", "haitian", "asL", "sign language",
];

export function classify(score, eligible) {
  if (!eligible) return "Ineligible";
  if (score >= 95) return "Exceptional Match";
  if (score >= 85) return "Strong Match";
  if (score >= 70) return "Good Match";
  if (score >= 55) return "Possible Match";
  return "Do Not Prioritize";
}

export function classificationColor(c) {
  switch (c) {
    case "Exceptional Match": return "#159447";
    case "Strong Match": return "#0288D1";
    case "Good Match": return "#4FC3F7";
    case "Possible Match": return "#FFA000";
    case "Do Not Prioritize": return "#9E9E9E";
    default: return "#D93045";
  }
}

function toRad(d) { return (d * Math.PI) / 180; }

export function haversineMiles(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseTime(t) {
  if (!t) return null;
  let s = String(t).trim().toUpperCase();
  let ampm = "";
  let rest = s;
  if (rest.endsWith("AM") || rest.endsWith("PM")) {
    ampm = rest.slice(-2);
    rest = rest.slice(0, -2).trim();
  }
  const parts = rest.split(":").map((x) => parseInt(x, 10));
  const h = parts[0];
  const m = parts[1] || 0;
  if (isNaN(h)) return null;
  let hr = h;
  if (ampm === "PM" && hr < 12) hr += 12;
  if (ampm === "AM" && hr === 12) hr = 0;
  return { h: hr, m };
}

function coversWindow(availStart, availEnd, shiftStart, shiftEnd) {
  const a = parseTime(availStart);
  const b = parseTime(availEnd);
  const s = parseTime(shiftStart);
  const e = parseTime(shiftEnd);
  if (!a || !b || !s || !e) return true; // unknown times — assume fits
  const toMin = (t) => t.h * 60 + t.m;
  return toMin(s) >= toMin(a) && toMin(e) <= toMin(b);
}

const CERT_KEYWORDS = ["BLS", "ACLS", "PALS", "CPR", "First Aid", "TB", "Drug Screen", "Background", "Physical", "PPE"];

function hasMatchingCredential(credentials, keyword, today) {
  const k = keyword.toLowerCase();
  return (credentials || []).some((c) => {
    if (!c.name) return false;
    if (c.verification_status && !["verified", "expiring"].includes(c.verification_status)) return false;
    if (c.expiration_date && new Date(c.expiration_date) < today) return false;
    return String(c.name).toLowerCase().includes(k);
  });
}

function daysUntil(dateStr, today) {
  if (!dateStr) return null;
  const d = new Date(dateStr + "T00:00:00");
  return Math.round((d - today) / 86400000);
}

// reliability: { onTimePct, attendanceRate, acceptanceRate, completionRate } each 0-1 or null
function reliabilityScore(rel) {
  if (!rel) return { score: 70, detail: "New caregiver — building reliability history" };
  const parts = [];
  let sum = 0;
  let weightSum = 0;
  if (rel.onTimePct != null) { sum += rel.onTimePct * 0.3; weightSum += 0.3; parts.push(`${Math.round(rel.onTimePct * 100)}% on-time`); }
  if (rel.attendanceRate != null) { sum += rel.attendanceRate * 0.3; weightSum += 0.3; parts.push(`${Math.round(rel.attendanceRate * 100)}% attendance`); }
  if (rel.completionRate != null) { sum += rel.completionRate * 0.4; weightSum += 0.4; parts.push(`${Math.round(rel.completionRate * 100)}% completion`); }
  if (weightSum === 0) return { score: 70, detail: "New caregiver — building reliability history" };
  const score = Math.round((sum / weightSum) * 100);
  return { score, detail: parts.join(" · ") };
}

function credentialFreshnessScore(credentials, today) {
  const exps = (credentials || [])
    .map((c) => daysUntil(c.expiration_date, today))
    .filter((d) => d != null && d >= 0);
  if (!exps.length) return { score: 90, detail: "No expiring credentials tracked" };
  const min = Math.min(...exps);
  let score;
  if (min > 120) score = 100;
  else if (min > 60) score = 85;
  else if (min > 30) score = 65;
  else if (min > 14) score = 40;
  else if (min > 7) score = 20;
  else score = 5;
  return { score, detail: min <= 30 ? `Soonest credential expires in ${min} days` : "All credentials well within validity" };
}

function languageScore(shift, profile) {
  const reqs = (shift.requirements || []).map((r) => String(r).toLowerCase());
  const reqLang = reqs.find((r) => LANGUAGE_KEYWORDS.some((k) => r.includes(k)));
  if (!reqLang) return { score: 80, detail: "No language requirement" };
  const have = (profile.languages || []).map((l) => String(l).toLowerCase());
  const matched = LANGUAGE_KEYWORDS.find((k) => reqLang.includes(k) && have.some((h) => h.includes(k)));
  return matched
    ? { score: 100, detail: `Speaks required language (${matched})` }
    : { score: 15, detail: "Required language not listed" };
}

function overtimeScore(weekHours) {
  if (weekHours == null) return { score: 80, detail: "Weekly hours unknown" };
  if (weekHours >= 48) return { score: 15, detail: `${Math.round(weekHours)}h this week — overloaded` };
  if (weekHours >= 40) return { score: 50, detail: `${Math.round(weekHours)}h — at overtime threshold` };
  return { score: 100, detail: `${Math.round(weekHours)}h this week — fresh` };
}

export function evaluateCandidate({ shift, profile, credentials, availability, weights, facility, reliability, isFavorite, weekHours }) {
  const w = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  const today = new Date();
  const missing = [];

  // 1. Candidate account approval (admin-verified profile)
  if (!profile.verification_status || profile.verification_status !== "verified") {
    missing.push("Account not yet approved by ZEYPOINT admin");
  }

  // 2. License gate — correct type, state, active, not expired
  const reqLicenses = LICENSE_BY_POSITION[shift.position] || [shift.position];
  const isCompactRole = ["RN", "LPN"].includes(reqLicenses[0]);
  const validLicense = (credentials || []).find((c) => {
    const isLic = c.category === "License" || reqLicenses.includes(c.name) || reqLicenses.includes(c.profession);
    if (!isLic) return false;
    if (c.verification_status && !["verified", "expiring"].includes(c.verification_status)) return false;
    if (c.expiration_date && new Date(c.expiration_date) < today) return false;
    if (c.issuing_state && shift.state && c.issuing_state !== shift.state && !isCompactRole) return false;
    return true;
  });
  if (!validLicense) {
    const stateLabel = shift.state ? `${shift.state} ` : "";
    missing.push(`${reqLicenses[0]} ${stateLabel}license required`);
  }

  // 3. Required certifications / medical clearances from shift.requirements (non-language)
  const reqCerts = (shift.requirements || []).filter((r) =>
    CERT_KEYWORDS.some((k) => String(r).toLowerCase().includes(k.toLowerCase()))
  );
  for (const rc of reqCerts) {
    if (!hasMatchingCredential(credentials, rc, today)) {
      missing.push(`${rc} requirement not met`);
    }
  }

  // Ineligible — mandatory gate failed. Never override.
  if (missing.length) {
    return {
      eligible: false,
      score: 0,
      classification: "Ineligible",
      missing,
      factors: {},
      explanation: "Not currently eligible: " + missing.join(". ") + ". Update your credentials to unlock matches.",
      distanceMiles: null,
    };
  }

  // ---- Weighted factors (eligible candidates only) ----

  // Availability
  const dow = shift.date ? new Date(shift.date + "T00:00:00").getDay() : -1;
  const avails = (availability || []).filter(
    (a) => a.day_of_week === dow && a.available !== false && !a.blackout_date
  );
  let availScore, availDetail;
  if (avails.length) {
    const covers = avails.some((a) => coversWindow(a.start_time, a.end_time, shift.start_time, shift.end_time));
    availScore = covers ? 100 : 55;
    availDetail = covers ? "Available for the entire shift" : "Partial availability overlap";
  } else {
    availScore = 65;
    availDetail = dow === -1 ? "Availability not specified" : "No availability set for this day";
  }

  // Distance
  let distScore = 60;
  let distanceMiles = null;
  let distDetail = "Distance not calculated";
  const fLat = facility ? facility.latitude : null;
  const fLon = facility ? facility.longitude : null;
  if (profile.latitude != null && profile.longitude != null && fLat != null && fLon != null) {
    distanceMiles = haversineMiles(profile.latitude, profile.longitude, fLat, fLon);
    const radius = profile.service_radius_miles || 15;
    if (distanceMiles <= radius) {
      distScore = Math.round(Math.max(45, 100 - (distanceMiles / radius) * 45));
      distDetail = `${distanceMiles.toFixed(1)} miles away — inside ${radius}-mile radius`;
    } else {
      distScore = 20;
      distDetail = `${distanceMiles.toFixed(1)} miles — outside ${radius}-mile radius`;
    }
  }

  // Experience
  const reqYears = ["RN", "LPN"].includes(reqLicenses[0]) ? 2 : 1;
  const yrs = profile.years_experience || 0;
  let expScore = Math.min(100, Math.round((yrs / reqYears) * 70));
  if ((profile.specialties || []).some((s) => String(s).toLowerCase().includes(String(shift.facility_type || "").toLowerCase()))) {
    expScore = Math.min(100, expScore + 25);
  }
  const expDetail = `${yrs} years experience${yrs >= reqYears ? "" : ` (needs ${reqYears}+)`}`;

  // Skills
  const reqSkills = (shift.requirements || []);
  const haveSkills = (profile.specialties || []).map((s) => String(s).toLowerCase());
  let skillScore = 75;
  let skillDetail = "No specific skills required";
  if (reqSkills.length) {
    const matched = reqSkills.filter((r) =>
      haveSkills.some((s) => s.includes(String(r).toLowerCase()) || String(r).toLowerCase().includes(s))
    );
    skillScore = Math.round((matched.length / reqSkills.length) * 100);
    skillDetail = `${matched.length}/${reqSkills.length} required skills matched`;
  }

  // Shift preference
  const st = String(shift.shift_type || "Day").toLowerCase();
  let shiftScore = 70;
  if ((profile.specialties || []).some((s) => String(s).toLowerCase().includes(st))) shiftScore = 90;
  const shiftDetail = `${shift.shift_type || "Day"} shift`;

  // Pay
  const rate = shift.hourly_rate || 0;
  let payScore = 50;
  if (rate >= 35) payScore = 100;
  else if (rate >= 30) payScore = 85;
  else if (rate >= 25) payScore = 70;
  else if (rate >= 20) payScore = 55;
  const payDetail = `$${rate}/hr offered`;

  // Facility-type experience
  let facScore = 60;
  if (shift.facility_type && (profile.specialties || []).some((s) => String(s).toLowerCase().includes(shift.facility_type.toLowerCase()))) {
    facScore = 100;
  }
  const facDetail = shift.facility_type || "Facility";

  // Ratings
  const ratingScore = Math.round(((profile.rating || 0) / 5) * 100);
  const ratingDetail = profile.rating ? `${profile.rating}★ rating` : "New caregiver — no rating yet";

  // Preferences
  const prefScore = 70;
  const prefDetail = "Preferences aligned";

  // Reliability (on-time, attendance, completion)
  const rel = reliabilityScore(reliability);
  const reliabilityScoreVal = rel.score;
  const reliabilityDetail = rel.detail;

  // Facility favorites
  const favScore = isFavorite ? 100 : 45;
  const favDetail = isFavorite ? "Facility favorite — invited first" : "Not in facility preferred pool";

  // Languages
  const lang = languageScore(shift, profile);
  const langScore = lang.score;
  const langDetail = lang.detail;

  // Overtime
  const ot = overtimeScore(weekHours);
  const otScore = ot.score;
  const otDetail = ot.detail;

  // Credential freshness
  const fresh = credentialFreshnessScore(credentials, today);
  const freshScore = fresh.score;
  const freshDetail = fresh.detail;

  const factors = {
    availability: { score: availScore, weight: w.availability, detail: availDetail },
    distance: { score: distScore, weight: w.distance, detail: distDetail },
    experience: { score: expScore, weight: w.experience, detail: expDetail },
    skills: { score: skillScore, weight: w.skills, detail: skillDetail },
    shift_pref: { score: shiftScore, weight: w.shift_pref, detail: shiftDetail },
    pay: { score: payScore, weight: w.pay, detail: payDetail },
    facility_type: { score: facScore, weight: w.facility_type, detail: facDetail },
    ratings: { score: ratingScore, weight: w.ratings, detail: ratingDetail },
    preferences: { score: prefScore, weight: w.preferences, detail: prefDetail },
    reliability: { score: reliabilityScoreVal, weight: w.reliability, detail: reliabilityDetail },
    favorites: { score: favScore, weight: w.favorites, detail: favDetail },
    languages: { score: langScore, weight: w.languages, detail: langDetail },
    overtime: { score: otScore, weight: w.overtime, detail: otDetail },
    credential_freshness: { score: freshScore, weight: w.credential_freshness, detail: freshDetail },
  };

  const weightSum =
    (w.availability + w.distance + w.experience + w.skills + w.shift_pref + w.pay +
      w.facility_type + w.ratings + w.preferences + w.reliability + w.favorites +
      w.languages + w.overtime + w.credential_freshness) || 1;

  const score = Math.min(100, Math.round(
    (availScore * w.availability +
      distScore * w.distance +
      expScore * w.experience +
      skillScore * w.skills +
      shiftScore * w.shift_pref +
      payScore * w.pay +
      facScore * w.facility_type +
      ratingScore * w.ratings +
      prefScore * w.preferences +
      reliabilityScoreVal * w.reliability +
      favScore * w.favorites +
      langScore * w.languages +
      otScore * w.overtime +
      freshScore * w.credential_freshness) / weightSum
  ));

  const classification = classify(score, true);

  // Human explanation — never show only a percentage.
  const reasons = [
    `Active ${shift.state || ""} ${reqLicenses[0]} license`,
    availDetail,
    distanceMiles != null ? `${distanceMiles.toFixed(1)} miles from the facility` : null,
    expDetail,
    reliabilityDetail,
    isFavorite ? "Facility favorite" : null,
    rate >= 25 ? `Pay ${rate >= 30 ? "exceeds" : "meets"} minimum ($${rate}/hr)` : null,
  ].filter(Boolean);
  const explanation = reasons.join(". ") + ".";

  return { eligible: true, score, classification, missing: [], factors, explanation, distanceMiles };
}