'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Permanent: there is no trash for leads, so the confirm names the lead.
export default function DeleteLeadButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!window.confirm(`Delete the lead from ${name}? This cannot be undone.`)) return;
    setBusy(true);
    const res = await fetch(`/api/leads/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok) {
      router.refresh();
    } else {
      setBusy(false);
      window.alert('Could not delete this lead. Please try again.');
    }
  };

  return (
    <button className="btn btn-danger" type="button" onClick={remove} disabled={busy} style={{ marginTop: '0.75rem' }}>
      {busy ? 'Deleting...' : 'Delete lead'}
    </button>
  );
}
