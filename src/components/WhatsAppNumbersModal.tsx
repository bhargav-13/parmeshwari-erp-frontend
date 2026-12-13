import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { whatsappNumbersApi } from '../api/whatsappNumbers';
import type { WhatsAppNumberKind, WhatsAppNumberRow } from '../api/whatsappNumbers';
import { sendWhatsAppTest } from '../api/whatsappTest';
import './WhatsAppNumbersModal.css';

interface Props {
  kind: WhatsAppNumberKind;
  onClose: () => void;
}

const TEXT: Record<WhatsAppNumberKind, { title: string; who: string; statement: string }> = {
  contractor: { title: 'Contractor WhatsApp Numbers', who: 'contractor', statement: 'job work statement' },
  forging: { title: 'Forging Party WhatsApp Numbers', who: 'forging party', statement: 'forging statement' },
};

// Ten digits, with an optional 0, 91 or +country code in front
const isValidNumber = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return true;
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+')) return digits.length > 10;
  return digits.length === 10 || (digits.length === 11 && digits.startsWith('0')) || (digits.length === 12 && digits.startsWith('91'));
};

const WhatsAppNumbersModal: React.FC<Props> = ({ kind, onClose }) => {
  const text = TEXT[kind];
  const [rows, setRows] = useState<WhatsAppNumberRow[]>([]);
  const [saved, setSaved] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    whatsappNumbersApi
      .list(kind)
      .then((data) => {
        if (!active) return;
        const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name));
        setRows(sorted);
        setSaved(Object.fromEntries(sorted.map((r) => [r.id, r.whatsappNo])));
      })
      .catch(() => active && setError('Could not load the list. Please try again.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [kind]);

  const change = (id: number, value: string) =>
    setRows((current) => current.map((r) => (r.id === id ? { ...r, whatsappNo: value } : r)));

  const save = async (row: WhatsAppNumberRow) => {
    setError(null);
    setSavingId(row.id);
    try {
      await whatsappNumbersApi.save(kind, row);
      setSaved((current) => ({ ...current, [row.id]: row.whatsappNo.trim() }));
    } catch {
      setError(`Could not save the number for ${row.name}.`);
    } finally {
      setSavingId(null);
    }
  };

  const sendTest = async (row: WhatsAppNumberRow) => {
    setTestingId(row.id);
    try {
      await sendWhatsAppTest(kind === 'contractor' ? 'JOBWORK_STATEMENT' : 'FORGING_STATEMENT', { name: row.name });
    } finally {
      setTestingId(null);
    }
  };

  return createPortal(
    <div className="wa-numbers-overlay" onClick={onClose}>
      <div className="wa-numbers-dialog" role="dialog" aria-modal="true" aria-label={text.title} onClick={(e) => e.stopPropagation()}>
        <h2 className="wa-numbers-title">{text.title}</h2>
        <p className="wa-numbers-subtitle">
          On the 1st of every month, last month's {text.statement} goes to this number on WhatsApp. Leave it empty to
          send nothing to that {text.who}.
        </p>

        {error && <p className="wa-numbers-error">{error}</p>}

        <div className="wa-numbers-list">
          {loading && <p className="wa-numbers-empty">Loading…</p>}
          {!loading && rows.length === 0 && <p className="wa-numbers-empty">Nothing to show yet.</p>}
          {rows.map((row) => {
            const valid = isValidNumber(row.whatsappNo);
            const changed = row.whatsappNo.trim() !== (saved[row.id] || '');
            return (
              <div className="wa-numbers-row" key={row.id}>
                <span className="wa-numbers-name" title={row.name}>{row.name}</span>
                <input
                  type="tel"
                  inputMode="tel"
                  className={`wa-numbers-input ${valid ? '' : 'invalid'}`}
                  placeholder="10 digit number"
                  aria-label={`WhatsApp number for ${row.name}`}
                  value={row.whatsappNo}
                  onChange={(e) => change(row.id, e.target.value)}
                />
                <button
                  type="button"
                  className="wa-numbers-save"
                  disabled={!changed || !valid || savingId === row.id}
                  onClick={() => save(row)}
                >
                  {savingId === row.id ? 'Saving…' : changed ? 'Save' : 'Saved'}
                </button>
                <button
                  type="button"
                  className="wa-numbers-test"
                  title="Send last month's statement to a number you type, as a test"
                  disabled={testingId === row.id}
                  onClick={() => sendTest(row)}
                >
                  {testingId === row.id ? 'Sending…' : 'Send test'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="wa-numbers-actions">
          <button type="button" className="wa-numbers-close" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default WhatsAppNumbersModal;
