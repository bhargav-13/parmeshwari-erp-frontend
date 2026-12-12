import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { Subcontracting, SubRejectionEntry, SubRejectionHistory } from '../types';
import { subcontractingApi } from '../api/subcontracting';
import { rejectionEditNotes } from '../utils/subcontractPeriod';
import DateInput from './DateInput';
import EditIcon from '../assets/edit.svg';
import DeleteIcon from '../assets/delete.svg';
import './AddSubcontractingModal.css';

interface RejectionModalProps {
  subcontract: Subcontracting;
  onClose: () => void;
  /** Called after every saved change, so the screen behind can reload */
  onChanged: () => void;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const formatKg = (n: number) => n.toFixed(3);
const formatMoney = (n: number) =>
  n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatDay = (iso?: string | null) => (iso ? format(new Date(iso), 'dd-MM-yyyy') : '-');
const formatStamp = (iso?: string | null) => (iso ? format(new Date(iso), 'dd-MM-yyyy hh:mm a') : '-');
const today = () => format(new Date(), 'yyyy-MM-dd');
const errorMessage = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } }).response?.data?.message || fallback;

const describe = (h: SubRejectionHistory): string => {
  if (h.source === 'RATE') return 'Rate changed';
  const where = h.source === 'RETURN' ? `on the return of ${formatDay(h.entryDate)}` : `dated ${formatDay(h.entryDate)}`;
  const what = h.action === 'ADDED' ? 'Added' : h.action === 'DELETED' ? 'Removed' : 'Edited';
  return `${what} ${where}`;
};

const change = (h: SubRejectionHistory): string => {
  if (h.source === 'RATE') return `₹${formatMoney(h.rateBefore || 0)} → ₹${formatMoney(h.rateAfter || 0)}`;
  const before = h.kgBefore != null ? `${formatKg(h.kgBefore)} kg` : '-';
  const after = h.kgAfter != null ? `${formatKg(h.kgAfter)} kg` : '-';
  return `${before} → ${after}`;
};

// A job work's rejection: what was rejected on its returns (changed on the return itself) plus
// dated rejections added here. Every one has a date, so statements and period totals pick it up
// by that date. Total kg x rate comes off the job pay. Every change is kept in the history.
const RejectionModal: React.FC<RejectionModalProps> = ({ subcontract, onClose, onChanged }) => {
  const [current, setCurrent] = useState(subcontract);
  const [history, setHistory] = useState<SubRejectionHistory[] | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [kg, setKg] = useState('');
  const [remark, setRemark] = useState('');
  const marketPrice = current.price || 0;
  const [rate, setRate] = useState(String(current.rejectionPrice ?? marketPrice));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const id = current.subcontractingId;

  const loadHistory = () =>
    subcontractingApi
      .getRejectionHistory(id)
      .then(setHistory)
      .catch(() => setHistory([]));

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const returnRows = (current.subReturns || []).filter((r) => (r.rejectionStock || 0) > 0);
  const entries = current.subRejections || [];
  const totalKg =
    current.rejectionStock ??
    returnRows.reduce((s, r) => s + (r.rejectionStock || 0), 0) + entries.reduce((s, r) => s + r.rejectionStock, 0);
  const savedRate = current.rejectionPrice ?? marketPrice;
  const rateNum = parseFloat(rate) || 0;
  const rateChanged = rate.trim() !== '' && Math.abs(rateNum - savedRate) >= 0.005;
  const amount = round2(totalKg * savedRate);
  const grossJobPay = (current.jobWorkPay || 0) * (current.sentStock || 0);

  const resetForm = () => {
    setEditingId(null);
    setDate(today());
    setKg('');
    setRemark('');
  };

  // Runs one change, then shows the job work as the server returned it
  const run = async (action: () => Promise<Subcontracting>, fallback: string) => {
    setError(null);
    try {
      setSaving(true);
      const updated = await action();
      setCurrent(updated);
      setRate(String(updated.rejectionPrice ?? updated.price ?? 0));
      resetForm();
      loadHistory();
      onChanged();
    } catch (err) {
      setError(errorMessage(err, fallback));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const kgNum = parseFloat(kg);
    if (!date) {
      setError('Pick the rejection date');
      return;
    }
    if (!(kgNum > 0)) {
      setError('Enter the rejected kg (more than 0)');
      return;
    }
    const data = { rejectionDate: date, rejectionStock: kgNum, remark: remark.trim() || null };
    run(
      () =>
        editingId != null
          ? subcontractingApi.updateRejectionEntry(id, editingId, data)
          : subcontractingApi.addRejectionEntry(id, data),
      'Failed to save rejection'
    );
  };

  const handleEdit = (entry: SubRejectionEntry) => {
    setError(null);
    setEditingId(entry.rejectionId);
    setDate(entry.rejectionDate);
    setKg(String(entry.rejectionStock));
    setRemark(entry.remark || '');
  };

  const handleDelete = (entry: SubRejectionEntry) => {
    if (!window.confirm(`Delete the rejection of ${formatKg(entry.rejectionStock)} kg dated ${formatDay(entry.rejectionDate)}?`)) return;
    run(() => subcontractingApi.deleteRejectionEntry(id, entry.rejectionId), 'Failed to delete rejection');
  };

  const handleSaveRate = () => {
    if (rate.trim() === '' || rateNum < 0) {
      setError('Enter the rate (0 or more)');
      return;
    }
    // Matching the market price sends null, so the job work keeps following its price
    run(
      () =>
        subcontractingApi.updateRejection(id, {
          rejectionPrice: Math.abs(rateNum - marketPrice) < 0.005 ? null : rateNum,
        }),
      'Failed to save rate'
    );
  };

  return (
    <div className="modal-overlay drawer-overlay" onClick={onClose}>
      <div className="modal-content small-modal rejection-modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Rejection · PBI-{id}</h2>

        <div className="modal-form">
          <table className="rejection-entries">
            <thead>
              <tr>
                <th>Date</th>
                <th>From</th>
                <th className="num">Rejection</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {returnRows.length === 0 && entries.length === 0 && (
                <tr>
                  <td colSpan={4} className="rejection-empty">No rejection recorded yet.</td>
                </tr>
              )}
              {returnRows.map((r) => (
                <tr key={`return-${r.returnId}`}>
                  <td>{formatDay(r.returnDate)}</td>
                  <td>
                    Return
                    <div className="rejection-sub">Change it by editing the return</div>
                  </td>
                  <td className="num">
                    {formatKg(r.rejectionStock || 0)} kg
                    {rejectionEditNotes(r.rejectionEdits).map((note, i) => (
                      <div key={i} className="rejection-edit-note">{note}</div>
                    ))}
                  </td>
                  <td></td>
                </tr>
              ))}
              {entries.map((entry) => (
                <tr key={`entry-${entry.rejectionId}`} className={editingId === entry.rejectionId ? 'editing' : ''}>
                  <td>{formatDay(entry.rejectionDate)}</td>
                  <td>
                    Rejection
                    {entry.remark && <div className="rejection-sub">{entry.remark}</div>}
                  </td>
                  <td className="num">
                    {formatKg(entry.rejectionStock)} kg
                    {rejectionEditNotes(entry.rejectionEdits).map((note, i) => (
                      <div key={i} className="rejection-edit-note">{note}</div>
                    ))}
                  </td>
                  <td className="rejection-row-actions">
                    <button type="button" className="icon-button" onClick={() => handleEdit(entry)} title="Edit rejection" disabled={saving}>
                      <img src={EditIcon} alt="Edit" width={15} height={15} />
                    </button>
                    <button type="button" className="icon-button" onClick={() => handleDelete(entry)} title="Delete rejection" disabled={saving}>
                      <img src={DeleteIcon} alt="Delete" width={15} height={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            {(returnRows.length > 0 || entries.length > 0) && (
              <tfoot>
                <tr>
                  <td colSpan={2}>Total</td>
                  <td className="num">{formatKg(totalKg)} kg</td>
                  <td></td>
                </tr>
              </tfoot>
            )}
          </table>

          <form onSubmit={handleSaveEntry} className="rejection-add">
            <div className="rejection-add-title">{editingId != null ? 'Edit rejection' : 'Add rejection'}</div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="rejectionDate">Date:</label>
                <DateInput id="rejectionDate" value={date} onChange={(e) => setDate(e.target.value)} className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rejectionKg">Rejection (Kg):</label>
                <input
                  id="rejectionKg"
                  type="number"
                  value={kg}
                  onChange={(e) => setKg(e.target.value)}
                  className="form-input"
                  step="0.001"
                  min="0"
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="rejectionRemark">Remark:</label>
              <input
                id="rejectionRemark"
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                className="form-input"
                maxLength={200}
              />
            </div>
            <div className="rejection-add-actions">
              <button type="submit" className="save-button" disabled={saving}>
                {saving ? 'Saving...' : editingId != null ? 'Save changes' : 'Add rejection'}
              </button>
              {editingId != null && (
                <button type="button" className="cancel-button" onClick={resetForm} disabled={saving}>
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          <div className="form-group">
            <label className="form-label" htmlFor="rejectionRate">Rate per Kg:</label>
            <div className="rejection-rate-row">
              <input
                id="rejectionRate"
                type="number"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="form-input"
                step="0.01"
                min="0"
              />
              <button type="button" className="save-button" onClick={handleSaveRate} disabled={saving || !rateChanged}>
                Save rate
              </button>
            </div>
            <span className="rejection-hint">
              Market price: ₹{formatMoney(marketPrice)}
              {Math.abs(rateNum - marketPrice) >= 0.005 && (
                <button type="button" className="rejection-reset" onClick={() => setRate(String(marketPrice))}>
                  Use this
                </button>
              )}
            </span>
          </div>

          <div className="rejection-calc">
            <div className="rejection-calc-row">
              <span>Job Pay ({formatKg(current.sentStock || 0)} × ₹{formatMoney(current.jobWorkPay || 0)})</span>
              <span>₹{formatMoney(grossJobPay)}</span>
            </div>
            <div className="rejection-calc-row deduction">
              <span>Rejection ({formatKg(totalKg)} × ₹{formatMoney(savedRate)})</span>
              <span>- ₹{formatMoney(amount)}</span>
            </div>
            <div className="rejection-calc-row total">
              <span>Net Job Pay</span>
              <span>₹{formatMoney(grossJobPay - amount)}</span>
            </div>
          </div>

          <div className="rejection-history">
            <button type="button" className="rejection-history-toggle" onClick={() => setShowHistory(!showHistory)}>
              History{history ? ` (${history.length})` : ''} {showHistory ? '▴' : '▾'}
            </button>
            {showHistory && (
              history == null ? (
                <div className="rejection-empty">Loading...</div>
              ) : history.length === 0 ? (
                <div className="rejection-empty">No changes recorded yet. History is kept from the day this was added.</div>
              ) : (
                <table className="rejection-entries rejection-history-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Who</th>
                      <th>What</th>
                      <th className="num">Before → After</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td>{formatStamp(h.changedAt)}</td>
                        <td>{h.changedBy || '-'}</td>
                        <td>
                          {describe(h)}
                          {h.note && <div className="rejection-sub">{h.note}</div>}
                        </td>
                        <td className="num">{change(h)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RejectionModal;
