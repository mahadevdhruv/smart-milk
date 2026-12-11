import { money, litres, todayIso } from './format';
import { displayName, monthLabel, translate, type Lang } from '../i18n';

export interface BillPdfInput {
  bill: any;
  customer: any;
  vendor: any;
  lang: Lang;
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortId(id: unknown): string {
  const clean = String(id ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
  return clean || 'BILL';
}

/** A readable, filesystem-safe file name for the shared PDF. */
export function billPdfFileName(bill: any, customer: any): string {
  const month = String(bill?.periodStart ?? '').slice(0, 7) || 'bill';
  const name = String(customer?.name ?? 'customer')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'customer';
  return `Smart-Milk-Bill-${month}-${name}.pdf`;
}

/** Build a self-contained, localized HTML statement that expo-print renders to PDF. */
export function buildBillHtml({ bill, customer, vendor, lang }: BillPdfInput): string {
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const month = String(bill?.periodStart ?? '').slice(0, 7);
  const monthText = monthLabel(month, lang);
  const customerName = displayName(customer, lang);
  const lines = (bill?.lines ?? []).slice().sort((a: any, b: any) => String(a.date).localeCompare(String(b.date)));
  const finalised = bill?.status === 'finalised';
  const statusLabel = tr(`status.${bill?.status ?? 'draft'}`);
  const businessName = vendor?.businessName || vendor?.name || 'Smart Milk';

  const lineRows = lines.map((line: any) => {
    const description = line.kind === 'extra' ? tr('bd.extra') : tr('pdf.regular');
    const note = line.note ? ` · ${esc(line.note)}` : '';
    return `<tr>
      <td>${esc(line.date)}</td>
      <td>${esc(description)}${note}</td>
      <td class="num">${esc(litres(line.qty))}</td>
      <td class="num">${esc(money(line.rate))}</td>
      <td class="num">${esc(money(line.amount))}</td>
    </tr>`;
  }).join('');

  const emptyRow = `<tr><td colspan="5" class="empty">${esc(tr('bd.noLines'))}</td></tr>`;

  const summary = (label: string, value: string, cls = '') =>
    `<div class="row ${cls}"><span>${esc(label)}</span><span class="tnum">${esc(value)}</span></div>`;

  const owner = vendor?.name && vendor.name !== businessName ? vendor.name : '';

  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(tr('pdf.title'))} - ${esc(monthText)}</title>
<style>
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    margin: 0;
    color: #191C1D;
    font-family: 'Noto Sans', 'Noto Sans Devanagari', 'Noto Sans Gujarati', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
    font-size: 12px;
    line-height: 1.45;
    background: #FFFFFF;
  }
  .sheet { max-width: 760px; margin: 0 auto; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 18px; padding-bottom: 14px; border-bottom: 3px solid #0F5C6E; }
  .biz { font-size: 21px; font-weight: 800; color: #004352; letter-spacing: -0.2px; }
  .owner { font-size: 12px; font-weight: 600; color: #1D343B; margin-top: 2px; }
  .muted { color: #4B626A; font-size: 11px; }
  .badge { display: inline-block; padding: 5px 11px; border-radius: 999px; font-size: 11px; font-weight: 700; white-space: nowrap; }
  .badge.finalised { background: #DDF2EA; color: #1F7A5C; }
  .badge.draft { background: #FDF3E1; color: #9A6B1F; }
  h1 { font-size: 18px; margin: 18px 0 0; color: #004352; }
  .month { font-size: 13px; font-weight: 700; color: #0F5C6E; margin-top: 2px; }
  .meta { display: flex; flex-wrap: wrap; gap: 10px 28px; margin-top: 14px; padding: 11px 13px; background: #F2F5F7; border: 1px solid #D5DDE1; border-radius: 10px; }
  .meta .item { display: flex; flex-direction: column; gap: 1px; min-width: 120px; }
  .meta .k { font-size: 10px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; color: #6D7A7F; }
  .meta .v { font-size: 12px; font-weight: 700; color: #191C1D; }
  .billto { margin-top: 14px; padding: 11px 13px; border: 1px solid #D5DDE1; border-radius: 10px; }
  .billto .k { font-size: 10px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; color: #6D7A7F; }
  .billto .name { font-size: 14px; font-weight: 800; color: #191C1D; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  thead { display: table-header-group; }
  thead th { background: #0F5C6E; color: #FFFFFF; text-align: left; font-size: 10.5px; letter-spacing: 0.3px; text-transform: uppercase; padding: 8px 10px; }
  tbody td { padding: 7px 10px; border-bottom: 1px solid #D5DDE1; vertical-align: top; }
  tbody tr { page-break-inside: avoid; }
  tbody tr:nth-child(even) td { background: #F7F9FA; }
  .num { text-align: right; white-space: nowrap; }
  .empty { text-align: center; color: #6D7A7F; padding: 18px 10px; }
  .summary { margin: 16px 0 0 auto; width: 340px; max-width: 100%; page-break-inside: avoid; }
  .summary .row { display: flex; justify-content: space-between; gap: 16px; padding: 6px 0; border-bottom: 1px solid #E3E9EC; }
  .summary .row.grand { border-top: 2px solid #0F5C6E; border-bottom: none; margin-top: 4px; padding-top: 10px; font-size: 15px; font-weight: 800; color: #004352; }
  .tnum { font-variant-numeric: tabular-nums; }
  .pay { margin-top: 16px; padding: 10px 13px; background: #DDF2EA; border: 1px solid #B7E3D3; border-radius: 10px; display: flex; justify-content: space-between; gap: 16px; align-items: center; page-break-inside: avoid; }
  .pay .k { font-size: 10px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; color: #1F7A5C; }
  .pay .v { font-size: 14px; font-weight: 800; color: #0B3D2E; }
  .footer { margin-top: 22px; padding-top: 12px; border-top: 1px solid #D5DDE1; color: #4B626A; font-size: 10.5px; page-break-inside: avoid; }
  .footer .thanks { font-size: 12px; font-weight: 700; color: #1D343B; margin-bottom: 3px; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="biz">${esc(businessName)}</div>
        ${owner ? `<div class="owner">${esc(owner)}</div>` : ''}
        ${vendor?.address ? `<div class="muted">${esc(vendor.address)}</div>` : ''}
        ${vendor?.mobile ? `<div class="muted">${esc(tr('pdf.mobile'))}: ${esc(vendor.mobile)}</div>` : ''}
      </div>
      <span class="badge ${finalised ? 'finalised' : 'draft'}">${esc(statusLabel)}</span>
    </div>

    <h1>${esc(tr('pdf.title'))}</h1>
    <div class="month">${esc(monthText)}</div>

    <div class="meta">
      <div class="item"><span class="k">${esc(tr('pdf.billNo'))}</span><span class="v">${esc(shortId(bill?.id))}</span></div>
      <div class="item"><span class="k">${esc(tr('pdf.period'))}</span><span class="v">${esc(bill?.periodStart)} – ${esc(bill?.periodEnd)}</span></div>
      <div class="item"><span class="k">${esc(tr('pdf.generated'))}</span><span class="v">${esc(todayIso())}</span></div>
      <div class="item"><span class="k">${esc(tr('pdf.status'))}</span><span class="v">${esc(statusLabel)}</span></div>
    </div>

    <div class="billto">
      <div class="k">${esc(tr('pdf.billTo'))}</div>
      <div class="name">${esc(customerName || tr('screen.customer'))}</div>
      ${customer?.mobile ? `<div class="muted">${esc(tr('pdf.mobile'))}: ${esc(customer.mobile)}</div>` : ''}
      ${customer?.address ? `<div class="muted">${esc(customer.address)}</div>` : ''}
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:18%">${esc(tr('pdf.date'))}</th>
          <th>${esc(tr('pdf.description'))}</th>
          <th class="num" style="width:14%">${esc(tr('pdf.qty'))}</th>
          <th class="num" style="width:15%">${esc(tr('pdf.rate'))}</th>
          <th class="num" style="width:17%">${esc(tr('pdf.amount'))}</th>
        </tr>
      </thead>
      <tbody>
        ${lines.length ? lineRows : emptyRow}
      </tbody>
    </table>

    <div class="summary">
      ${summary(tr('pdf.totalQty'), litres(bill?.totalQty ?? 0))}
      ${summary(tr('pdf.amountDue'), money(bill?.amountDue ?? 0))}
      ${summary(tr('pdf.previousBalance'), money(bill?.previousBalance ?? 0))}
      ${summary(tr('pdf.adjustments'), money(bill?.adjustments ?? 0))}
      ${summary(tr('pdf.payments'), money(bill?.paymentsInPeriod ?? 0))}
      ${summary(tr('pdf.rounding'), money(bill?.roundingDiff ?? 0))}
      ${summary(tr('pdf.amountPayable'), money(bill?.amountPayable ?? 0), 'grand')}
    </div>

    ${vendor?.upiId ? `<div class="pay"><div><div class="k">${esc(tr('pdf.upi'))}</div><div class="v">${esc(vendor.upiId)}</div></div><div class="muted">${esc(tr('pdf.note'))}</div></div>` : ''}

    <div class="footer">
      ${vendor?.footer ? `<div class="thanks">${esc(vendor.footer)}</div>` : ''}
      <div>${esc(tr('pdf.note'))}</div>
    </div>
  </div>
</body>
</html>`;
}
