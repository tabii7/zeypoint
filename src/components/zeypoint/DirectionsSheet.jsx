import React, { useState } from 'react';
import { MapPin, Navigation, Copy, X, Car } from 'lucide-react';
import { toast } from '@/components/ui/use-toast';

export function buildGoogleUrl({ address, placeId }) {
  const enc = encodeURIComponent(address || '');
  let url = `https://www.google.com/maps/dir/?api=1&destination=${enc}`;
  if (placeId) url += `&destination_place_id=${encodeURIComponent(placeId)}`;
  return url;
}

export function buildWazeUrl({ address, lat, lng }) {
  if (lat != null && lng != null) {
    return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes&utm_source=zeypoint`;
  }
  return `https://waze.com/ul?q=${encodeURIComponent(address || '')}&navigate=yes&utm_source=zeypoint`;
}

export function useDirections() {
  const [data, setData] = useState(null);

  const launch = (d) => {
    const pref = d && d.preferredApp ? d.preferredApp : 'ask';
    if (pref === 'google') { window.open(buildGoogleUrl(d), '_blank'); return; }
    if (pref === 'waze') { window.open(buildWazeUrl(d), '_blank'); return; }
    setData(d);
  };
  const close = () => setData(null);
  const sheet = data ? <DirectionsSheet data={data} onClose={close} /> : null;
  return { launch, sheet };
}

export default function DirectionsSheet({ data, onClose }) {
  const address = (data && data.address) || '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast({ title: 'Address copied' });
    } catch {
      toast({ title: 'Could not copy address', variant: 'destructive' });
    }
  };

  const open = (url) => { window.open(url, '_blank'); onClose(); };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-md bg-white rounded-t-3xl p-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-gray-900">Get Directions</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4 flex items-start gap-1">
          <MapPin className="w-3 h-3 mt-0.5 shrink-0" /> <span className="break-words">{address}</span>
        </p>

        <div className="space-y-2">
          <button
            onClick={() => open(buildGoogleUrl(data))}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 active:bg-gray-50"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
              <Navigation className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-sm font-semibold text-gray-900">Google Maps</span>
          </button>

          <button
            onClick={() => open(buildWazeUrl(data))}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 active:bg-gray-50"
          >
            <div className="w-9 h-9 rounded-lg bg-cyan-50 flex items-center justify-center">
              <Car className="w-4 h-4 text-cyan-600" />
            </div>
            <span className="text-sm font-semibold text-gray-900">Waze</span>
          </button>

          <button
            onClick={copy}
            className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 active:bg-gray-50"
          >
            <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center">
              <Copy className="w-4 h-4 text-gray-600" />
            </div>
            <span className="text-sm font-semibold text-gray-900">Copy Address</span>
          </button>

          {(data && (data.parking || data.entrance)) && (
            <div className="p-3 rounded-xl bg-purple-50">
              <p className="text-xs font-bold text-[#2E1A47] mb-1">Parking &amp; Entrance Instructions</p>
              {data.entrance && <p className="text-xs text-gray-600 mb-0.5"><b>Entrance:</b> {data.entrance}</p>}
              {data.parking && <p className="text-xs text-gray-600"><b>Parking:</b> {data.parking}</p>}
            </div>
          )}

          <button onClick={onClose} className="w-full py-3 text-sm font-semibold text-gray-500">Cancel</button>
        </div>
        <p className="text-[10px] text-gray-400 text-center mt-2">Directions open your maps app or browser. This does not start check-in.</p>
      </div>
    </div>
  );
}