import type { jsPDF } from 'jspdf';
import { PROFESSIONAL_SIGNATURE_DATA_URI } from './pdf-signature-data';

export { PROFESSIONAL_SIGNATURE_DATA_URI };

export const toPdfSafeText = (input: string | number | undefined | null): string => {
  if (input === undefined || input === null) return '';
  return String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '')
    .trim();
};

export const sanitizePdfFilePart = (str: string): string =>
  (str || 'paciente')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'paciente';

export const fitPdfSingleLine = (doc: jsPDF, text: string, maxW: number, fontSize: number): string => {
  doc.setFontSize(fontSize);
  const safe = toPdfSafeText(text);
  if (!safe) return '-';
  if (doc.getTextWidth(safe) <= maxW) return safe;
  let trimmed = safe;
  while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxW) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
};

export const drawPdfClinicHeader = (
  doc: jsPDF,
  documentTitle: string,
  subtitleRight: string,
  marginX = 14,
  pageRight = 196
) => {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(6, 95, 70);
  doc.text(toPdfSafeText('CRN Nutrição'), marginX, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(toPdfSafeText('Dr. Antônio Feitoza - Nutricionista'), marginX, 25.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30, 41, 59);
  doc.text(toPdfSafeText(documentTitle), pageRight, 19.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(toPdfSafeText(subtitleRight), pageRight, 25, { align: 'right' });

  doc.setDrawColor(5, 150, 105);
  doc.setLineWidth(0.6);
  doc.line(marginX, 29, pageRight, 29);
};

export const drawPdfSignatureFooter = (
  doc: jsPDF,
  currentY: number,
  documentDescription = 'Documento clínico gerado digitalmente pelo sistema CRN Nutrição.',
  marginX = 14,
  pageRight = 196
) => {
  let baseY = currentY;
  if (baseY + 28 > 286) {
    doc.addPage();
    baseY = 20;
  }

  const footerTopY = Math.max(baseY + 6, 258);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(marginX, footerTopY, pageRight, footerTopY);

  // Left copyright / document metadata
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(toPdfSafeText(documentDescription), marginX, footerTopY + 15.5);
  doc.text(toPdfSafeText('© 2026 CRN Nutrição - Dr. Antônio Feitoza.'), marginX, footerTopY + 20);

  // Right signature image + dashed line + professional caption
  const sigLineLeft = 140;
  const sigLineRight = pageRight;
  const sigCenterX = (sigLineLeft + sigLineRight) / 2;
  const sigImgWidth = 42;
  const sigImgHeight = 13.6;
  const sigImgX = sigCenterX - sigImgWidth / 2;
  const sigImgY = footerTopY + 1.8;

  try {
    doc.addImage(
      PROFESSIONAL_SIGNATURE_DATA_URI,
      'PNG',
      sigImgX,
      sigImgY,
      sigImgWidth,
      sigImgHeight,
      'prof_sig',
      'FAST'
    );
  } catch (e) {
    console.error('Erro ao inserir imagem da assinatura no PDF:', e);
  }

  const lineY = footerTopY + 16;
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(sigLineLeft, lineY, sigLineRight, lineY);
  doc.setLineDashPattern([], 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(toPdfSafeText('Dr. Antônio Feitoza'), sigCenterX, lineY + 4.2, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text(toPdfSafeText('Assinatura do Profissional'), sigCenterX, lineY + 7.6, { align: 'center' });
};

export const triggerPdfDownload = (doc: jsPDF, fileName: string) => {
  const pdfBlob = doc.output('blob');
  const blobUrl = URL.createObjectURL(pdfBlob);

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60000);
};
