import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { buildBillHtml, billPdfFileName, type BillPdfInput } from './billPdfHtml';
import { translate } from '../i18n';

export type { BillPdfInput, BillFormat } from './billPdfHtml';
export { buildBillHtml, buildTraditionalBillHtml, billPdfFileName } from './billPdfHtml';

/**
 * Render the bill to a PDF and open the system share sheet.
 * Only the file is shared — no text body — so WhatsApp opens with the PDF attached.
 */
export async function shareBillPdf(input: BillPdfInput): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('sharing-unavailable');

  const html = buildBillHtml(input);
  const { uri } = await Print.printToFileAsync({ html });

  let fileUri = uri;
  const cacheDir = FileSystem.cacheDirectory;
  if (cacheDir) {
    try {
      const target = `${cacheDir}${billPdfFileName(input.bill, input.customer)}`;
      await FileSystem.deleteAsync(target, { idempotent: true });
      await FileSystem.copyAsync({ from: uri, to: target });
      fileUri = target;
    } catch {
      // Fall back to the original print output path if the rename fails.
    }
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: 'application/pdf',
    dialogTitle: translate(input.lang, 'pdf.shareTitle'),
    UTI: 'com.adobe.pdf',
  });
}
