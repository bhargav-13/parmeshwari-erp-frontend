import React, { useMemo } from 'react';
import type { OrderRequest } from '../types';
import './AddOrderModal.css';
import './OrderInvoicePreview.css';

interface OrderInvoicePreviewProps {
  order: OrderRequest;
  partyName: string;
  invoiceNumber: string;
}

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const money = (value?: number | null) =>
  `₹ ${(Number(value) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const qty = (value?: number | null) => (Number(value) > 0 ? Number(value).toLocaleString('en-IN') : '-');

const formatDate = (value?: string | Date | null) => {
  if (!value) return '-';
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? '-' : value.toLocaleDateString('en-GB');
  }
  const text = String(value);
  const [y, m, d] = text.slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : text;
};

// The order invoice shows the GST and non-GST parts together, so it is the plain format: no logo,
// company name or any other reference to the business. (The GST invoice with the logo is made on
// the server, from the Invoice page.) The same HTML drives the on-screen preview and the printed
// copy, so what the user sees is exactly what they get.
export const buildInvoiceHtml = ({ order, partyName, invoiceNumber }: OrderInvoicePreviewProps) => {
  const onlinePercent = Math.round((100 - (Number(order.offlineBillPercent) || 0)) * 100) / 100;
  const lines = order.products.filter((p) => p.productName || Number(p.totalAmount) > 0);
  const isPiece = (p: (typeof lines)[number]) => (p.quantityUnit ? p.quantityUnit === 'pc' : Number(p.quantityPc) > 0);
  const totalKg = lines.reduce((sum, p) => sum + (isPiece(p) ? 0 : Number(p.quantityKg) || 0), 0);
  const totalPc = lines.reduce((sum, p) => sum + (isPiece(p) ? Number(p.quantityPc) || 0 : 0), 0);

  const rows = lines.length
    ? lines
        .map((p, index) => {
          const isPc = isPiece(p);
          const hasRejection = Number(p.rejectionAmount) > 0;
          return `<tr${hasRejection ? ' class="has-rej"' : ''}>
            <td class="c">${index + 1}</td>
            <td class="l name">${escapeHtml(p.productName || '-')}</td>
            <td>${isPc ? '-' : qty(p.quantityKg)}</td>
            <td>${isPc ? qty(p.quantityPc) : '-'}</td>
            <td>${Number(p.marketRate) || 0}${isPc ? ' /pc' : ''}</td>
            <td>${isPc ? '-' : Number(p.rateDifference) || 0}</td>
            <td class="amt">${money(p.totalAmount)}</td>
          </tr>${hasRejection
            ? `<tr class="rej">
            <td></td>
            <td class="l">Less rejection</td>
            <td>${isPc ? '-' : qty(p.rejectedQuantity)}</td>
            <td>${isPc ? qty(p.rejectedQuantity) : '-'}</td>
            <td></td><td></td>
            <td class="amt">- ${money(p.rejectionAmount)}</td>
          </tr>`
            : ''}`;
        })
        .join('')
    : '<tr><td colspan="7" class="empty">No items added yet</td></tr>';

  const summary: Array<[string, string, boolean?]> = [
    ['Items Total', money(order.productsTotal)],
    [`Official Bill (${onlinePercent}%)`, money(order.officialBillAmount)],
    ['GST (18%)', money(order.gst)],
    ...(Number(order.rejectionTotal) > 0
      ? [['Less Rejection', `- ${money(order.rejectionTotal)}`, true] as [string, string, boolean]]
      : []),
    [`Offline Total (${Math.round((100 - onlinePercent) * 100) / 100}%)`, money(order.offlineTotal)],
  ];
  if (Number(order.transport) > 0) summary.push(['Transport', money(order.transport)]);

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/>
<title>Invoice ${escapeHtml(invoiceNumber)} - ${escapeHtml(partyName || 'Order')}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; font-size: 12px; color: #332f2f; background: #fff; }
  .page { max-width: 800px; margin: 0 auto; padding: 26px 28px 22px; border-top: 6px solid #332f2f; }
  .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 14px; border-bottom: 1.5px solid #332f2f; }
  .title { font-size: 26px; font-weight: 700; letter-spacing: 3px; line-height: 1; }
  .meta { border-collapse: collapse; }
  .meta td { font-size: 11px; padding: 2px 0 2px 14px; text-align: right; font-weight: 600; }
  .meta td:first-child { color: #6b7280; text-align: left; padding-left: 0; font-weight: 400; }
  .billto { margin: 16px 0; background: #f6f6f5; border-left: 3px solid #6b7280; padding: 10px 12px; }
  .cap { font-size: 9px; font-weight: 700; letter-spacing: 1.2px; margin-bottom: 5px; }
  .billto .party { font-size: 14px; font-weight: 700; margin-bottom: 3px; word-break: break-word; }
  .billto .line { font-size: 11px; color: #4b5563; line-height: 1.55; }
  .billto .line span { color: #6b7280; display: inline-block; min-width: 82px; }
  table.items { width: 100%; border-collapse: collapse; }
  .items th { background: #332f2f; color: #fff; font-size: 10px; font-weight: 600; letter-spacing: .5px; text-transform: uppercase; padding: 8px; text-align: right; }
  .items td { padding: 9px 8px; border-bottom: 1px solid #e5e7eb; text-align: right; font-variant-numeric: tabular-nums; }
  .items .l { text-align: left; } .items .c { text-align: center; }
  .items td.name { font-weight: 600; }
  .items td.amt { font-weight: 600; white-space: nowrap; }
  .items td.empty { color: #9ca3af; padding: 18px; text-align: center; }
  .items tr.has-rej td { border-bottom: none; padding-bottom: 3px; }
  .items tr.rej td { color: #b91c1c; font-size: 11px; padding-top: 3px; padding-bottom: 7px; }
  .items tfoot td { border-bottom: none; border-top: 1.5px solid #332f2f; font-weight: 700; }
  .bottom { display: flex; justify-content: space-between; gap: 24px; margin-top: 16px; }
  .note { flex: 1; font-size: 11px; color: #4b5563; line-height: 1.5; }
  .note b { color: #332f2f; }
  .sum { width: min(300px, 100%); }
  .sum div { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #ececec; font-variant-numeric: tabular-nums; }
  .sum div span:first-child { color: #4b5563; }
  .sum div span:last-child { font-weight: 600; white-space: nowrap; }
  .sum .less span { color: #b91c1c !important; }
  .sum .grand { background: #332f2f; border: none; padding: 10px 12px; margin-top: 8px; font-size: 15px; }
  .sum .grand span { color: #fff !important; font-weight: 700; }
  .foot { margin-top: 56px; display: flex; justify-content: flex-end; }
  .sign { min-width: 200px; text-align: center; font-size: 11px; color: #4b5563; border-top: 1px solid #332f2f; padding-top: 4px; }
  @page { size: A4; margin: 10mm; }
  @media print { .page { padding: 0; border-top: none; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style></head>
<body><div class="page">
  <div class="head">
    <div class="title">INVOICE</div>
    <table class="meta">
      <tr><td>Invoice No.</td><td>${escapeHtml(invoiceNumber)}</td></tr>
      <tr><td>Date</td><td>${formatDate(order.orderDate)}</td></tr>
      <tr><td>Payment Date</td><td>${formatDate(order.paymentDate)}</td></tr>
    </table>
  </div>
  <div class="billto">
    <div class="cap">BILL TO</div>
    <div class="party">${escapeHtml(partyName || '-')}</div>
    <div class="line"><span>Contact no.</span>${escapeHtml(order.customerMobileNo || '-')}</div>
    <div class="line"><span>Email</span>${escapeHtml(order.customerEmail || '-')}</div>
  </div>
  <table class="items">
    <thead><tr><th class="c" style="width:34px">#</th><th class="l">Product</th><th>Qty (kg)</th><th>Qty (pc)</th><th>Market Rate</th><th>Rate Diff</th><th>Amount</th></tr></thead>
    <tbody>${rows}</tbody>
    ${lines.length
      ? `<tfoot><tr><td></td><td class="l">Items Total</td><td>${qty(totalKg)}</td><td>${qty(totalPc)}</td><td></td><td></td><td class="amt">${money(order.productsTotal)}</td></tr></tfoot>`
      : ''}
  </table>
  <div class="bottom">
    <div class="note">${order.note?.trim() ? `<b>Note:</b> ${escapeHtml(order.note.trim())}` : ''}</div>
    <div class="sum">
      ${summary
        .map(([label, value, less]) => `<div${less ? ' class="less"' : ''}><span>${escapeHtml(label)}</span><span>${value}</span></div>`)
        .join('')}
      <div class="grand"><span>Grand Total</span><span>${money(order.grandTotal)}</span></div>
    </div>
  </div>
  <div class="foot"><div class="sign">Signature</div></div>
</div></body></html>`;
};

// Print the invoice through a hidden iframe; the browser's "Save as PDF" names the file from <title>
export const downloadInvoice = (props: OrderInvoicePreviewProps) => {
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  if (!doc || !iframe.contentWindow) {
    iframe.remove();
    return;
  }
  doc.open();
  doc.write(buildInvoiceHtml(props));
  doc.close();
  const win = iframe.contentWindow;
  setTimeout(() => {
    win.focus();
    win.print();
    setTimeout(() => iframe.remove(), 1000);
  }, 150);
};

const OrderInvoicePreview: React.FC<OrderInvoicePreviewProps> = (props) => {
  const html = useMemo(() => buildInvoiceHtml(props), [props.order, props.partyName, props.invoiceNumber]);

  return (
    <aside className="invoice-preview-panel" onClick={(e) => e.stopPropagation()}>
      <div className="invoice-preview-header">
        <div>
          <p className="invoice-preview-subtitle">Updates as you edit</p>
          <h3 className="invoice-preview-title">Invoice Preview</h3>
        </div>
        <button
          type="button"
          className="order-btn"
          data-variant="primary"
          onClick={() => downloadInvoice(props)}
        >
          Download PDF
        </button>
      </div>
      <div className="invoice-preview-paper">
        <iframe title="Invoice preview" srcDoc={html} className="invoice-preview-frame" />
      </div>
    </aside>
  );
};

export default OrderInvoicePreview;
