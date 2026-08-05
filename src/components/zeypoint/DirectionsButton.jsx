import React, { useState, useRef, useEffect } from 'react';
import { Navigation } from 'lucide-react';

export default function DirectionsButton({ address, className, label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  if (!address) return null;
  const enc = encodeURIComponent(address);
  const links = [
    { name: 'Google Maps', url: `https://www.google.com/maps/dir/?api=1&destination=${enc}`, color: '#2E1A47' },
    { name: 'Waze', url: `https://waze.com/ul?q=${enc}&navigate=yes`, color: '#0288D1' },
  ];

  return (
    <div className="relative inline-block" ref={ref}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen((o) => !o); }}
        className={className || 'flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2E1A47] text-white text-xs font-semibold'}
      >
        {label || 'Get Directions'} <Navigation className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-1 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1">
          {links.map((l) => (
            <a
              key={l.name}
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => { e.stopPropagation(); setOpen(false); }}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: l.color }} />
              {l.name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}