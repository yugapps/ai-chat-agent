'use client';

import { useEffect, useMemo, useState } from 'react';

function relative(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

/**
 * Relative time depends on the clock, so the server and the browser disagree
 * whenever a minute boundary passes between render and hydration. That is a
 * hydration mismatch (React error 418), which only shows up in a production
 * build. Render the absolute timestamp first, then swap to the relative form
 * once mounted.
 */
export default function TimeAgo({ iso }: { iso: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const absolute = useMemo(() => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
  }, [iso]);

  if (!absolute) return null;

  return (
    <time dateTime={iso} title={absolute}>
      {mounted ? relative(iso) : absolute}
    </time>
  );
}
