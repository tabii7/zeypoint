import React from 'react';
import { Link } from 'react-router-dom';

const ARIA_LABEL = 'ZeyPoint — Every Point. Every Possibility.';

export default function ZeypointLogo({
  size = 40,
  to,
  className = '',
}) {
  const h = Math.round(size * 1.6);
  const mark = (
    <div
      className={`inline-flex items-center gap-2 shrink-0 ${className}`}
      style={{ height: h }}
      aria-label={ARIA_LABEL}
    >
      <span
        className="inline-flex items-center justify-center rounded-lg font-bold text-white"
        style={{
          width: h,
          height: h,
          background: '#2E1A47',
          fontSize: Math.max(12, Math.round(h * 0.38)),
          letterSpacing: '-0.02em',
        }}
      >
        Z
      </span>
      <span
        className="font-bold tracking-tight"
        style={{ color: '#2E1A47', fontSize: Math.max(14, Math.round(h * 0.42)) }}
      >
        ZEYPOINT
      </span>
    </div>
  );

  if (to) {
    return (
      <Link to={to} aria-label={ARIA_LABEL} className="inline-flex">
        {mark}
      </Link>
    );
  }
  return mark;
}
