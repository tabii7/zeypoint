import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/api/apiClient';
import { MapPin, ChevronRight, Loader2, Clock, Navigation } from 'lucide-react';
import ZeypointLogo from '@/components/zeypoint/ZeypointLogo';
import DirectionsButton from '@/components/zeypoint/DirectionsButton';

const ATL = [33.749, -84.388];
const GA_CITY_COORDS = {
  Atlanta: [33.749, -84.388], Decatur: [33.774, -84.296], 'Sandy Springs': [33.924, -84.378],
  Marietta: [33.953, -84.549], Smyrna: [33.886, -84.514], Roswell: [34.023, -84.362],
  Lawrenceville: [33.953, -83.989], Conyers: [33.668, -84.018], Tucker: [33.855, -84.221],
  Woodstock: [34.101, -84.519],
};
function coordsFor(s) { return GA_CITY_COORDS[s.city] || ATL; }
function haversineMiles(a, b) {
  const R = 3958.8;
  const dLat = (b[0] - a[0]) * Math.PI / 180, dLng = (b[1] - a[1]) * Math.PI / 180;
  const la1 = a[0] * Math.PI / 180, la2 = b[0] * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

// Location-based shift map (keyless OpenStreetMap embed) + nearby list.
export default function ShiftMap() {
  const [shifts, setShifts] = useState(null);

  useEffect(() => {
    api.entities.Shift.list('-date', 200)
      .then(l => setShifts((l || []).filter(s => s.status === 'published')))
      .catch(() => setShifts([]));
  }, []);

  const withDist = (shifts || [])
    .map(s => ({ ...s, _dist: s.distance_miles ?? Number(haversineMiles(ATL, coordsFor(s)).toFixed(1)) }))
    .sort((a, b) => a._dist - b._dist);

  const bbox = '-84.55,33.62,-84.18,33.88';
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=33.749,-84.388`;

  return (
    <div className="flex flex-col bg-white min-h-screen">
      <div className="bg-[#0288D1] px-4 pt-3 pb-4">
        <div className="flex items-center justify-between mb-1">
          <ZeypointLogo variant="compact" tone="light" size={28} to="/app" />
          <Link to="/app/shifts" className="text-xs font-semibold text-white/90">List view →</Link>
        </div>
        <h1 className="text-lg font-bold text-white">Shifts near you</h1>
        <p className="text-xs text-white/80">Map centered on metro Atlanta</p>
      </div>

      <div className="px-4 pt-4">
        <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-sm">
          <iframe title="Shift map" src={mapSrc} className="w-full h-56" loading="lazy" style={{ border: 0 }} />
        </div>
      </div>

      <div className="flex-1 px-4 pt-4 pb-6">
        {!shifts ? (
          <div className="flex items-center justify-center py-10 text-gray-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
        ) : withDist.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-10">No open shifts right now.</p>
        ) : (
          <div className="space-y-3">
            {withDist.map(s => {
              const net = s.worker_estimated_pay || Math.round((s.hourly_rate || 0) * (s.duration_hours || 8) * 0.88);
              return (
                <div key={s.id} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-start justify-between">
                    <Link to={`/app/shifts/${s.id}`} className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-gray-900 truncate">{s.facility_name}</p>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                        <MapPin className="w-3 h-3" /> {s.city || 'Atlanta'}, {s.state || 'GA'}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                        <Clock className="w-3 h-3" /> {s.start_time}–{s.end_time}
                      </div>
                    </Link>
                    <div className="text-right shrink-0 ml-3">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0288D1] bg-blue-50 px-2 py-1 rounded-full">
                        <Navigation className="w-3 h-3" /> {s._dist} mi
                      </span>
                      <p className="text-xs text-[#0288D1] font-bold mt-1">${net}</p>
                      <p className="text-[10px] text-gray-400">net</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link to={`/app/shifts/${s.id}`} className="flex-1 text-center py-2.5 border border-[#2E1A47] text-[#2E1A47] text-xs font-bold rounded-xl">Details</Link>
                    <div className="flex-1">
                      <DirectionsButton address={`${s.facility_name}, ${s.city || 'Atlanta'}, ${s.state || 'GA'}`} className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#0288D1] text-white text-xs font-bold rounded-xl" label="Directions" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}