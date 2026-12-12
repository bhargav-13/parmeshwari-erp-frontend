import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import type { Crome, Subcontracting, SubReturn, SubReturnRequest, SubOrderRequest, SubSend, SubSendRequest } from '../types';
import { SubcontractingStatus } from '../types';
import { subcontractingApi } from '../api/subcontracting';
import { cromeApi } from '../api/crome';
import ReturnRecordModal from './ReturnRecordModal';
import EditSendModal from './EditSendModal';
import RejectionModal from './RejectionModal';
import AddSubcontractingModal from './AddSubcontractingModal';
import CromeModal from './CromeModal';
import DeleteImpactDialog from './DeleteImpactDialog';
import EditIcon from '../assets/edit.svg';
import DeleteIcon from '../assets/delete.svg';
import ReturnIcon from '../assets/return.svg';
import { rejectionEditNotes, subcontractTotals, type MonthRange } from '../utils/subcontractPeriod';
import './SubcontractingCard.css';
import '../styles/StatusDropdown.css';

interface SubcontractingCardProps {
  subcontract: Subcontracting;
  /** Month range the card's figures cover; null = all time */
  period: MonthRange | null;
  onDelete: (id: number) => Promise<void>;
  onRefresh: () => void;
}

const SubcontractingCard: React.FC<SubcontractingCardProps> = ({ subcontract, period, onDelete, onRefresh }) => {
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isRejectionModalOpen, setIsRejectionModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingReturn, setEditingReturn] = useState<SubReturn | null>(null);
  const [editingSend, setEditingSend] = useState<SubSend | null>(null);
  const [cromeReturnId, setCromeReturnId] = useState<number | null>(null);
  const [status, setStatus] = useState(subcontract.status);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSentExpanded, setIsSentExpanded] = useState(false);
  // Crome records grouped by the return chunk they were sent from.
  // A chunk with any Crome record hides its "Send to Crome" button.
  const [cromesByReturnId, setCromesByReturnId] = useState<Map<number, Crome[]>>(new Map());

  useEffect(() => {
    if (!subcontract.cromeCount) {
      setCromesByReturnId(new Map());
      return;
    }
    let cancelled = false;
    cromeApi
      .getCromesBySubcontractingId(subcontract.subcontractingId)
      .then(cromes => {
        if (cancelled) return;
        const grouped = new Map<number, Crome[]>();
        cromes.forEach(c => {
          if (c.subcontractingReturnId == null) return;
          const list = grouped.get(c.subcontractingReturnId) || [];
          list.push(c);
          grouped.set(c.subcontractingReturnId, list);
        });
        setCromesByReturnId(grouped);
      })
      .catch(err => console.error('Error fetching cromes:', err));
    return () => {
      cancelled = true;
    };
  }, [subcontract.subcontractingId, subcontract.cromeCount]);

  // Everything on the card is worked out for the period picked on the page (all time = the order's totals)
  const totals = subcontractTotals(subcontract, period);
  const allSubReturns = subcontract.subReturns || [];
  const hasMultipleSends = (subcontract.subSends || []).length > 1;
  const visibleSends = totals.sends;
  const subReturns = totals.returns;
  const periodSent = totals.sentStock;
  const totalNetReturnRounded = totals.netReturned;
  const usedStock = totals.usedStock;
  const totalAmount = totals.totalValue;
  const rejectionKg = totals.rejectionKg;
  // The Rejection button opens the whole job work's rejection, so it shows the order's total
  const orderRejectionKg = subcontract.rejectionStock
    ?? allSubReturns.reduce((sum, r) => sum + (r.rejectionStock || 0), 0)
      + (subcontract.subRejections || []).reduce((sum, r) => sum + (r.rejectionStock || 0), 0);
  const periodRejections = totals.rejections;
  const rejectionAmount = totals.rejectionAmount;
  const grossJobPay = totals.grossJobPay;

  const sentToCromeCount = subReturns.filter(r => r.returnId != null && cromesByReturnId.has(r.returnId)).length;
  const totalSentToCrome = subReturns
    .flatMap(r => (r.returnId != null ? cromesByReturnId.get(r.returnId) || [] : []))
    .reduce((sum, c) => sum + (c.sentStock || 0), 0);
  const returnedPercent = periodSent > 0
    ? Math.min(100, Math.max(0, (totalNetReturnRounded / periodSent) * 100))
    : 0;

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd-MM-yyyy');
  };

  const formatQty = (value: number) => value.toFixed(3);

  const formatMoney = (value: number) =>
    value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const getStatusClass = (status: SubcontractingStatus) => {
    switch (status) {
      case SubcontractingStatus.COMPLETED:
        return 'status-completed';
      case SubcontractingStatus.IN_PROCESS:
        return 'status-in-process';
      case SubcontractingStatus.REJECTED:
        return 'status-rejected';
      default:
        return '';
    }
  };


  const handleReturnRecord = async (data: SubReturnRequest) => {
    try {
      await subcontractingApi.returnSubcontracting(subcontract.subcontractingId, data);
      setIsReturnModalOpen(false);
      onRefresh();
    } catch (error) {
      console.error('Error returning record:', error);
      throw error;
    }
  };

  const handleUpdateReturn = async (data: SubReturnRequest) => {
    if (editingReturn?.returnId == null) return;
    await subcontractingApi.updateReturn(subcontract.subcontractingId, editingReturn.returnId, data);
    setEditingReturn(null);
    onRefresh();
  };

  const handleDeleteReturn = async (ret: SubReturn) => {
    if (ret.returnId == null) return;
    if (!window.confirm(`Delete the return of ${formatQty(ret.returnStock)} ${subcontract.unit} on ${formatDate(ret.returnDate)}?`)) return;
    try {
      await subcontractingApi.deleteReturn(subcontract.subcontractingId, ret.returnId);
      onRefresh();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to delete return');
    }
  };

  const handleUpdateSend = async (data: SubSendRequest) => {
    if (editingSend?.sendId == null) return;
    await subcontractingApi.updateSend(subcontract.subcontractingId, editingSend.sendId, data);
    setEditingSend(null);
    onRefresh();
  };

  const handleDeleteSend = async (send: SubSend) => {
    if (send.sendId == null) return;
    if (!window.confirm(`Delete the lot of ${formatQty(send.sentStock)} ${subcontract.unit} sent on ${formatDate(send.sendDate)}?`)) return;
    try {
      await subcontractingApi.deleteSend(subcontract.subcontractingId, send.sendId);
      onRefresh();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to delete sent lot');
    }
  };

  const handleStatusChange = async (newStatus: SubcontractingStatus) => {
    try {
      setIsUpdatingStatus(true);
      await subcontractingApi.updateSubcontractingStatus(subcontract.subcontractingId, newStatus);
      setStatus(newStatus);
      onRefresh();
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleDelete = () => setIsDeleteDialogOpen(true);

  const handleEdit = async (data: SubOrderRequest) => {
    try {
      await subcontractingApi.updateSubcontracting(subcontract.subcontractingId, data);
      setIsEditModalOpen(false);
      onRefresh();
    } catch (error) {
      console.error('Error updating subcontract:', error);
      throw error;
    }
  };

  // Prepare initial data for edit modal
  const initialEditData: SubOrderRequest = {
    contractorId: subcontract.contractor.contractorId,
    itemId: subcontract.item.subItemId,
    orderDate: subcontract.orderDate,
    sentStock: subcontract.sentStock,
    jobWorkPay: subcontract.jobWorkPay,
    price: subcontract.price,
    unit: subcontract.unit,
    remark: subcontract.remark || '',
  };

  return (
    <div className="subcontracting-card">
      <div className="card-header">
        <div className="card-header-left">
          <div className="card-title-group">
            <h3 className="card-order-id">
              PBI-{subcontract.subcontractingId} ({new Date(subcontract.orderDate).getFullYear()})
            </h3>
            <p className="card-contractor">{subcontract.contractor.name}</p>
          </div>

          <div className="card-actions">
            <button
              type="button"
              className="icon-button edit-button"
              onClick={() => setIsEditModalOpen(true)}
              title="Edit"
            >
              <img src={EditIcon} alt="Edit" className="icon-img" />
            </button>
            <button
              type="button"
              className="icon-button delete-button"
              onClick={handleDelete}
              title="Delete"
            >
              <img src={DeleteIcon} alt="Delete" className="icon-img" />
            </button>
          </div>
        </div>

        <div className="card-dates">
          <span className="card-date">Order Date : {formatDate(subcontract.orderDate)}</span>
          {allSubReturns.length > 0 && (
            <span className="card-date">Last Return : {formatDate(allSubReturns[allSubReturns.length - 1].returnDate)}</span>
          )}
        </div>
      </div>

      <div className="card-body">
        <div className="material-section">
          <h4 className="section-title">{subcontract.item.name}</h4>

          {/* Summary strip */}
          <div className="sc-summary">
            <div className="sc-stat">
              <span className="sc-stat-label">Sent</span>
              <span className="sc-stat-value">{formatQty(periodSent)} <small>{subcontract.unit}</small></span>
            </div>
            <div className="sc-stat">
              <span className="sc-stat-label">Net Returned</span>
              <span className="sc-stat-value sc-green">{formatQty(totalNetReturnRounded)} <small>{subcontract.unit}</small></span>
            </div>
            <div className="sc-stat">
              <span className="sc-stat-label">Used Stock</span>
              <span className="sc-stat-value">{formatQty(usedStock)} <small>{subcontract.unit}</small></span>
            </div>
            <div className="sc-stat">
              <span className="sc-stat-label">In Crome</span>
              <span className="sc-stat-value sc-purple">
                {sentToCromeCount}/{subReturns.length} <small>chunks</small>
              </span>
              {totalSentToCrome > 0 && (
                <span className="sc-stat-sub">{formatQty(totalSentToCrome)} {subcontract.unit}</span>
              )}
            </div>
            <div className="sc-progress" title={`${returnedPercent.toFixed(1)}% returned`}>
              <div className="sc-progress-fill" style={{ width: `${returnedPercent}%` }} />
            </div>
          </div>

          <div className="crome-details-container sc-details">
            {/* SENT Details */}
            <div className="crome-detail-block sc-sent-block">
              {hasMultipleSends ? (
                <>
                  <button
                    type="button"
                    className="sc-return-header sc-sent-header"
                    onClick={() => setIsSentExpanded(!isSentExpanded)}
                    aria-expanded={isSentExpanded}
                  >
                    <span className="sc-return-title">Sent Details ({visibleSends.length})</span>
                    <span className="sc-expand-toggle">
                      {isSentExpanded ? 'Collapse' : 'Expand'}
                      <span className={`sc-chevron ${isSentExpanded ? 'expanded' : ''}`}>▾</span>
                    </span>
                  </button>

                  {isSentExpanded && (
                    <div className="sc-return-list sc-sent-list">
                      {visibleSends.length === 0 && (
                        <div className="sc-return-row sc-muted sc-sent-empty">No lots sent in this period.</div>
                      )}
                      {visibleSends.map((send, index) => (
                        <div key={send.sendId ?? index} className="sc-return-row">
                          <div className="sc-return-main">
                            <div className="detail-row">
                              <span className="sc-return-date">{formatDate(send.sendDate)}</span>
                              <span className="detail-value">{formatQty(send.sentStock)} {subcontract.unit}</span>
                            </div>
                            <div className="detail-row">
                              <span className="detail-label">
                                Rate ₹{formatMoney(send.price)} · Job ₹{formatMoney(send.jobWorkPay)}
                              </span>
                              <span className="detail-value">₹{formatMoney(send.sentStock * send.price)}</span>
                            </div>
                            {send.remark && (
                              <div className="detail-row">
                                <span className="detail-label sc-muted">{send.remark}</span>
                              </div>
                            )}
                          </div>
                          {send.sendId != null && (
                            <div className="sc-row-actions">
                              <button type="button" className="icon-button edit-button" onClick={() => setEditingSend(send)} title="Edit sent lot">
                                <img src={EditIcon} alt="Edit" className="icon-img" />
                              </button>
                              <button type="button" className="icon-button delete-button" onClick={() => handleDeleteSend(send)} title="Delete sent lot">
                                <img src={DeleteIcon} alt="Delete" className="icon-img" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="block-header">Sent Details</div>
              )}
              <div className="detail-row">
                <span className="detail-label">Sent Stock</span>
                <span className="detail-value">{formatQty(periodSent)} {subcontract.unit}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Total Pieces</span>
                <span className="detail-value">{(periodSent * 25).toLocaleString('en-IN')} Pc</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">{hasMultipleSends ? 'Avg Rate' : 'Rate'}</span>
                <span className="detail-value">₹{formatMoney(totals.avgPrice)} / {subcontract.unit}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">{hasMultipleSends ? 'Avg Job Work' : 'Job Work'}</span>
                <span className="detail-value">₹{formatMoney(totals.avgJobWork)} / {subcontract.unit}</span>
              </div>
              <div className="detail-row total-row">
                <span className="detail-label">Total Value</span>
                <span className="detail-value">₹{formatMoney(totalAmount)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Job Pay</span>
                <span className="detail-value">₹{formatMoney(grossJobPay)}</span>
              </div>
              {rejectionKg > 0 && (
                <>
                  <div className="detail-row">
                    <span className="detail-label">
                      Rejection {formatQty(rejectionKg)} kg × ₹{formatMoney(totals.rejectionRate)}
                    </span>
                    <span className="detail-value sc-red">- ₹{formatMoney(rejectionAmount)}</span>
                  </div>
                  <div className="detail-row total-row">
                    <span className="detail-label">Net Job Pay</span>
                    <span className="detail-value">₹{formatMoney(grossJobPay - rejectionAmount)}</span>
                  </div>
                </>
              )}
            </div>

            {/* RETURN Details (List) */}
            {subReturns.length > 0 || periodRejections.length > 0 ? (
              <div className="crome-detail-block return-block">
                <button
                  type="button"
                  className="sc-return-header"
                  onClick={() => setIsExpanded(!isExpanded)}
                  aria-expanded={isExpanded}
                >
                  <span className="sc-return-title">
                    Return Details ({subReturns.length})
                    {periodRejections.length > 0 && ` · Rejections (${periodRejections.length})`}
                  </span>
                  <span className="sc-expand-toggle">
                    {isExpanded ? 'Collapse' : 'Expand'}
                    <span className={`sc-chevron ${isExpanded ? 'expanded' : ''}`}>▾</span>
                  </span>
                </button>

                {isExpanded && (
                  <div className="sc-return-list">
                    {subReturns.map((ret, index) => {
                      const retDeduction = (ret.packagings || []).reduce((d, p) => d + (p.packagingWeight || 0) * (p.packagingCount || 0), 0);
                      const retNet = ret.netReturnStock ?? (ret.returnStock - retDeduction - (ret.rejectionStock || 0));
                      const pkgDisplay = (ret.packagings || []).map(p => `${p.packagingCount} ${p.packagingType}`).join(', ') || '-';
                      const retCromes = ret.returnId != null ? cromesByReturnId.get(ret.returnId) : undefined;
                      const retCromeSent = (retCromes || []).reduce((sum, c) => sum + (c.sentStock || 0), 0);
                      const retCromeReturned = !!retCromes && retCromes.every(c => c.cromeReturn);
                      return (
                        <div key={ret.returnId ?? index} className="sc-return-row">
                          <div className="sc-return-main">
                            <div className="detail-row">
                              <span className="sc-return-date">{formatDate(ret.returnDate)}</span>
                              <span className="detail-value">{formatQty(ret.returnStock)} {subcontract.unit} <span className="sc-muted">(Gr)</span></span>
                            </div>
                            <div className="detail-row">
                              <span className="detail-label">
                                Pkg: {pkgDisplay}
                                {(ret.rejectionStock || 0) > 0 && <> · Rej: {formatQty(ret.rejectionStock || 0)}</>}
                              </span>
                              <span className="detail-value">Net: {formatQty(retNet)}</span>
                            </div>
                            {rejectionEditNotes(ret.rejectionEdits).map((note, i) => (
                              <div key={i} className="detail-row">
                                <span className="detail-label sc-edit-note">Rej: {note}</span>
                              </div>
                            ))}
                          </div>
                          <div className="sc-return-crome">
                            {retCromes ? (
                              <span
                                className={`sc-crome-chip ${retCromeReturned ? 'returned' : 'in-crome'}`}
                                title={retCromes.map(c => `${formatDate(c.cromeDate)} · ${c.partyName}`).join('\n')}
                              >
                                {retCromeReturned ? 'Crome Returned' : 'In Crome'} · {formatQty(retCromeSent)} {subcontract.unit}
                              </span>
                            ) : ret.returnId != null && (
                              <button
                                type="button"
                                className="sc-send-crome-btn"
                                onClick={() => setCromeReturnId(ret.returnId!)}
                              >
                                Send to Crome
                              </button>
                            )}
                          </div>
                          {ret.returnId != null && (
                            <div className="sc-row-actions">
                              <button type="button" className="icon-button edit-button" onClick={() => setEditingReturn(ret)} title="Edit return">
                                <img src={EditIcon} alt="Edit" className="icon-img" />
                              </button>
                              {!retCromes && (
                                <button type="button" className="icon-button delete-button" onClick={() => handleDeleteReturn(ret)} title="Delete return">
                                  <img src={DeleteIcon} alt="Delete" className="icon-img" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {periodRejections.map((rej) => (
                      <div key={`rej-${rej.rejectionId}`} className="sc-return-row sc-rejection-row">
                        <div className="sc-return-main">
                          <div className="detail-row">
                            <span className="sc-return-date">{formatDate(rej.rejectionDate)}</span>
                            <span className="detail-value sc-red">Rejection: {formatQty(rej.rejectionStock)} {subcontract.unit}</span>
                          </div>
                          {rej.remark && (
                            <div className="detail-row">
                              <span className="detail-label sc-muted">{rej.remark}</span>
                            </div>
                          )}
                          {rejectionEditNotes(rej.rejectionEdits).map((note, i) => (
                            <div key={i} className="detail-row">
                              <span className="detail-label sc-edit-note">{note}</span>
                            </div>
                          ))}
                        </div>
                        <div className="sc-row-actions">
                          <button type="button" className="icon-button edit-button" onClick={() => setIsRejectionModalOpen(true)} title="Edit rejection">
                            <img src={EditIcon} alt="Edit" className="icon-img" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="detail-row total-row sc-return-total">
                  <span className="detail-label">Total Net Return</span>
                  <span className="detail-value">{formatQty(totalNetReturnRounded)} {subcontract.unit}</span>
                </div>
              </div>
            ) : (
              <div className="crome-detail-block pending-block">
                <span className="pending-text">{period && allSubReturns.length > 0 ? 'No returns in this period' : 'Pending Return'}</span>
              </div>
            )}
          </div>

          <div className="processes-section">
            <span className="processes-label">Processes</span>

            <div className="process-actions">
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as SubcontractingStatus)}
                className={`status-select-modern ${getStatusClass(status)}`}
                disabled={isUpdatingStatus}
                title="Update order status"
              >
                <option value={SubcontractingStatus.IN_PROCESS}>
                  {isUpdatingStatus ? 'Updating...' : 'In Process'}
                </option>
                <option value={SubcontractingStatus.COMPLETED}>Completed</option>
                <option value={SubcontractingStatus.REJECTED}>Rejected</option>
              </select>

              <button
                type="button"
                className="return-record-button"
                onClick={() => setIsReturnModalOpen(true)}
              >
                <img src={ReturnIcon} alt="Return" className="return-icon" />
                <span>Return Record</span>
              </button>

              <button
                type="button"
                className="return-record-button rejection-button"
                onClick={() => setIsRejectionModalOpen(true)}
                title="Rejections, their rate and history"
              >
                <span>Rejection{orderRejectionKg > 0 ? ` · ${formatQty(orderRejectionKg)} kg` : ''}</span>
              </button>

            </div>
          </div>

          {subcontract.remark && (
            <div className="remark-section">
              <span className="remark-label">Remark:</span>
              <p className="remark-text">{subcontract.remark}</p>
            </div>
          )}
        </div>
      </div>

      {isReturnModalOpen && (
        <ReturnRecordModal
          subcontract={subcontract}
          onClose={() => setIsReturnModalOpen(false)}
          onSubmit={handleReturnRecord}
        />
      )}

      {isRejectionModalOpen && (
        <RejectionModal
          subcontract={subcontract}
          onClose={() => setIsRejectionModalOpen(false)}
          onChanged={onRefresh}
        />
      )}

      {editingReturn && (
        <ReturnRecordModal
          subcontract={subcontract}
          initialReturn={editingReturn}
          onClose={() => setEditingReturn(null)}
          onSubmit={handleUpdateReturn}
        />
      )}

      {editingSend && (
        <EditSendModal
          send={editingSend}
          unit={subcontract.unit}
          onClose={() => setEditingSend(null)}
          onSubmit={handleUpdateSend}
        />
      )}

      {isEditModalOpen && (
        <AddSubcontractingModal
          onClose={() => setIsEditModalOpen(false)}
          onSubmit={handleEdit}
          initialData={initialEditData}
        />
      )}

      {isDeleteDialogOpen && (
        <DeleteImpactDialog
          title="Delete Job Work"
          subject={`job work PBI-${subcontract.subcontractingId}`}
          loadImpact={() => subcontractingApi.getDeleteImpact(subcontract.subcontractingId)}
          onConfirm={() => onDelete(subcontract.subcontractingId)}
          onClose={() => setIsDeleteDialogOpen(false)}
        />
      )}

      {cromeReturnId !== null && (
        <CromeModal
          subcontractingId={subcontract.subcontractingId}
          subcontractingReturnId={cromeReturnId}
          returnPackagings={allSubReturns.find(r => r.returnId === cromeReturnId)?.packagings}
          onClose={() => setCromeReturnId(null)}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
};

export default SubcontractingCard;
