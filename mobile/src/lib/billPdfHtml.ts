import { money, litres, todayIso } from './format';
import { displayName, monthLabel, translate, type Lang } from '../i18n';
import { daysInMonth } from '../domain/billing';

export type BillFormat = 'modern' | 'traditional';

export interface BillPdfInput {
  bill: any;
  customer: any;
  vendor: any;
  lang: Lang;
  /** Which bill design to render. Defaults to the modern invoice. */
  format?: BillFormat;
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

/** Render the bill using the selected design (defaults to the modern invoice). */
export function buildBillHtml(input: BillPdfInput): string {
  return input.format === 'traditional' ? buildTraditionalBillHtml(input) : buildModernBillHtml(input);
}

/** Build a self-contained, localized modern invoice that expo-print renders to PDF. */
export function buildModernBillHtml({ bill, customer, vendor, lang }: BillPdfInput): string {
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

function plainQty(n: number): string {
  return Number((Math.round(n * 100) / 100).toFixed(2)).toString();
}

/**
 * Traditional Gujarati milk ledger: two side-by-side half-month panels with
 * date / morning / evening columns, panel totals, paid / balance and a
 * signature line. Regular milk maps to the morning column; extras map to the
 * evening column so the totals still match the bill.
 */
export function buildTraditionalBillHtml({ bill, customer, vendor, lang }: BillPdfInput): string {
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const month = String(bill?.periodStart ?? '').slice(0, 7);
  const monthText = monthLabel(month, lang);
  const customerName = displayName(customer, lang);
  const businessName = vendor?.businessName || vendor?.name || 'Smart Milk';
  const owner = vendor?.name && vendor.name !== businessName ? vendor.name : '';
  const totalDays = month ? daysInMonth(month) : 31;
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

  const byDate: Record<string, { morning: number; evening: number }> = {};
  for (const line of (bill?.lines ?? []) as any[]) {
    const date = String(line?.date ?? '');
    if (!date) continue;
    const slot = byDate[date] || (byDate[date] = { morning: 0, evening: 0 });
    if (line.kind === 'extra') slot.evening += Number(line.qty) || 0;
    else slot.morning += Number(line.qty) || 0;
  }

  const dayRows = (from: number, to: number) => {
    const rows: string[] = [];
    let morning = 0;
    let evening = 0;
    for (let day = from; day <= to; day++) {
      const date = `${month}-${String(day).padStart(2, '0')}`;
      const slot = byDate[date];
      morning += slot?.morning ?? 0;
      evening += slot?.evening ?? 0;
      rows.push(`<tr>
        <td class="c-date">${day}</td>
        <td class="c-qty">${slot && slot.morning ? plainQty(slot.morning) : ''}</td>
        <td class="c-qty">${slot && slot.evening ? plainQty(slot.evening) : ''}</td>
      </tr>`);
    }
    // Keep both half-month panels roughly the same height.
    for (let day = to + 1; day <= from + 14; day++) {
      rows.push('<tr><td class="c-date"></td><td class="c-qty"></td><td class="c-qty"></td></tr>');
    }
    return { rows: rows.join(''), morning: round2(morning), evening: round2(evening) };
  };

  const first = dayRows(1, 15);
  const secondStart = 16;
  const second = dayRows(secondStart, Math.max(secondStart, totalDays));
  const totalLitres = round2(first.morning + first.evening + second.morning + second.evening);

  const panel = (totals: { rows: string; morning: number; evening: number }) => `
    <table class="ledger">
      <thead>
        <tr>
          <th class="c-date">${esc(tr('tp.date'))}</th>
          <th class="c-qty">${esc(tr('tp.morning'))}</th>
          <th class="c-qty">${esc(tr('tp.evening'))}</th>
        </tr>
      </thead>
      <tbody>${totals.rows}</tbody>
      <tfoot>
        <tr>
          <td>${esc(tr('tp.totalLitres'))}</td>
          <td class="c-qty">${totals.morning ? plainQty(totals.morning) : '–'}</td>
          <td class="c-qty">${totals.evening ? plainQty(totals.evening) : '–'}</td>
        </tr>
      </tfoot>
    </table>`;

  const paid = round2(Number(bill?.paymentsInPeriod) || 0);
  const balance = round2(Number(bill?.amountPayable) || 0);
  const amount = round2(Number(bill?.amountDue) || 0);

  return `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(tr('tp.bill'))} - ${esc(monthText)}</title>
<style>
  @page { size: A4; margin: 12mm 10mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; color: #111; background: #FFFFFF; font-family: 'Noto Sans', 'Noto Sans Gujarati', 'Noto Sans Devanagari', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; line-height: 1.35; }
  .sheet { max-width: 820px; margin: 0 auto; }
  .top { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; padding-bottom: 8px; border-bottom: 2px solid #111; }
  .biz-name { font-size: 19px; font-weight: 800; letter-spacing: 0.2px; }
  .biz-sub { font-size: 11px; color: #444; margin-top: 2px; }
  .doc { text-align: right; }
  .doc .kind { font-size: 13px; font-weight: 700; }
  .doc .month { font-size: 12px; color: #333; margin-top: 2px; }
  .party { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin: 10px 0 8px; }
  .party .lbl { font-weight: 700; font-size: 12px; }
  .party .val { font-size: 13px; font-weight: 700; border-bottom: 1px dotted #666; padding: 0 8px 1px; min-width: 110px; }
  .party .spacer { flex: 1; }
  .panels { display: flex; gap: 10px; align-items: flex-start; }
  .ledger { flex: 1; width: 50%; border-collapse: collapse; table-layout: fixed; }
  .ledger th, .ledger td { border: 1px solid #333; padding: 2px 5px; font-size: 11px; }
  .ledger thead th { background: #EAEAEA; font-weight: 700; text-align: center; }
  .ledger .c-date { width: 22%; text-align: center; }
  .ledger .c-qty { width: 39%; text-align: center; }
  .ledger tbody td { height: 15px; }
  .ledger tfoot td { background: #F3F3F3; font-weight: 700; }
  .ledger tfoot td:first-child { text-align: right; }
  .summary { margin-top: 12px; margin-left: auto; width: 330px; max-width: 100%; }
  .srow { display: flex; justify-content: space-between; gap: 14px; padding: 4px 0; border-bottom: 1px solid #BBBBBB; }
  .srow .k { color: #333; }
  .srow .v { font-weight: 700; font-variant-numeric: tabular-nums; }
  .srow.total { border-bottom: 2px solid #111; font-size: 14px; }
  .srow.balance .v { color: #8A1414; font-size: 15px; }
  .sign { display: flex; justify-content: flex-end; align-items: flex-end; gap: 8px; margin-top: 34px; font-size: 11px; color: #333; }
  .sign .line { border-bottom: 1px solid #333; width: 150px; height: 22px; }
  .note { margin-top: 14px; padding-top: 6px; border-top: 1px solid #CCCCCC; font-size: 10px; color: #555; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="biz-name">${esc(businessName)}</div>
        ${owner ? `<div class="biz-sub">${esc(owner)}</div>` : ''}
        ${vendor?.mobile ? `<div class="biz-sub">${esc(tr('pdf.mobile'))}: ${esc(vendor.mobile)}</div>` : ''}
      </div>
      <div class="doc">
        <div class="kind">${esc(tr('tp.bill'))}</div>
        <div class="month">${esc(monthText)}</div>
      </div>
    </div>

    <div class="party">
      <span class="lbl">${esc(tr('tp.name'))}:</span>
      <span class="val">${esc(customerName || tr('screen.customer'))}</span>
      <span class="spacer"></span>
      <span class="lbl">${esc(tr('tp.month'))}:</span>
      <span class="val">${esc(monthText)}</span>
    </div>

    <div class="panels">
      ${panel(first)}
      ${panel(second)}
    </div>

    <div class="summary">
      <div class="srow"><span class="k">${esc(tr('tp.totalLitres'))}</span><span class="v">${esc(plainQty(totalLitres))} L</span></div>
      <div class="srow"><span class="k">${esc(tr('pdf.amountDue'))}</span><span class="v">${esc(money(amount))}</span></div>
      <div class="srow"><span class="k">${esc(tr('tp.paid'))}</span><span class="v">${esc(money(paid))}</span></div>
      <div class="srow total balance"><span class="k">${esc(tr('tp.balance'))}</span><span class="v">${esc(money(balance))}</span></div>
    </div>

    <div class="sign"><span>${esc(tr('tp.signature'))}</span><span class="line"></span></div>

    <div class="note">${vendor?.footer ? `${esc(vendor.footer)} · ` : ''}${esc(tr('pdf.note'))}</div>
  </div>
</body>
</html>`;
}
