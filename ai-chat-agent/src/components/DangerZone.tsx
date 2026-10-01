'use client';

import { useState } from 'react';

type Props = {
  clientId: string;
  clientName: string;
  leadCount: number;
  isActive: boolean;
  isLastClient: boolean;
};

/*
 * Deleting a client removes their leads and any live sign-in links, and there
 * is no undo. So this panel defaults to the reversible option, deactivating,
 * and only reveals permanent deletion once someone has actually asked for it
 * and typed the business name.
 */
export default function DangerZone({
  clientId,
  clientName,
  leadCount,
  isActive,
  isLastClient,
}: Props) {
  const [armed, setArmed] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const toggleActive = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/clients', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: clientId, active: !isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ kind: 'error', text: data.error ?? 'Could not change the status.' });
        return;
      }
      setMessage({
        kind: 'ok',
        text: isActive
          ? `${clientName} is deactivated. Their chat agent stops answering and their portal link stops working.`
          : `${clientName} is live again.`,
      });
      window.setTimeout(() => window.location.reload(), 1200);
    } catch {
      setMessage({ kind: 'error', text: 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  };

  const confirmMatch = typed.trim().toLowerCase() === clientName.trim().toLowerCase();

  const remove = async () => {
    if (!confirmMatch) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch('/api/clients', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: clientId, confirm: typed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ kind: 'error', text: data.error ?? 'Could not delete the client.' });
        return;
      }
      window.location.href = '/';
    } catch {
      setMessage({ kind: 'error', text: 'Could not reach the server. Nothing was deleted.' });
      setBusy(false);
    }
  };

  return (
    <section className="panel danger-zone">
      <div className="panel-head">
        <h2>Status and deletion</h2>
        <span className={`pill ${isActive ? 'pill-live' : 'pill-off'}`}>
          {isActive ? 'Live' : 'Deactivated'}
        </span>
      </div>

      <div className="panel-body">
        <div className="danger-row">
          <div>
            <strong>
              {isActive ? 'Deactivate this agent' : 'Reactivate this agent'}
            </strong>
            <p className="field-hint">
              {isActive
                ? 'The chat button stops answering and the portal link stops working. Everything is kept, so you can switch it back on.'
                : 'Turns their chat agent back on. Their leads and knowledge base are untouched.'}
            </p>
          </div>
          <button className="btn" type="button" onClick={toggleActive} disabled={busy}>
            {isActive ? 'Deactivate' : 'Reactivate'}
          </button>
        </div>

        <div className="danger-row danger-row-hot">
          <div>
            <strong>Delete permanently</strong>
            <p className="field-hint">
              {leadCount > 0 ? (
                <>
                  This removes {clientName}, their {leadCount} captured lead
                  {leadCount === 1 ? '' : 's'}, and every conversation transcript. There is no undo.
                </>
              ) : (
                <>This removes {clientName} and their knowledge base. There is no undo.</>
              )}
            </p>
          </div>
          <button
            className="btn btn-danger"
            type="button"
            disabled={busy}
            onClick={() => {
              setArmed((v) => !v);
              setMessage(null);
            }}
          >
            {armed ? 'Cancel' : 'Delete'}
          </button>
        </div>

        {armed && (
          <div className="delete-confirm">
            <label htmlFor={`confirm-${clientId}`}>
              Type <strong>{clientName}</strong> to confirm
            </label>
            <input
              id={`confirm-${clientId}`}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={clientName}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              className="btn btn-danger"
              type="button"
              disabled={!confirmMatch || busy}
              onClick={remove}
            >
              {busy ? 'Deleting...' : `Delete ${clientName} for good`}
            </button>
            {isLastClient && (
              <p className="field-hint">
                This is your only client. Deleting it is fine, but you will have no clients left
                until you add another.
              </p>
            )}
          </div>
        )}

        {message && (
          <p
            className={message.kind === 'ok' ? 'callout callout-success' : 'callout callout-warn'}
            role="status"
          >
            {message.text}
          </p>
        )}
      </div>
    </section>
  );
}