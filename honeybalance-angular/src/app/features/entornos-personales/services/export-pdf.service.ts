import { Injectable } from '@angular/core';
import type { jsPDF } from 'jspdf';
import { ModuloClave } from '../models/modulo-def.model';
import {
  PdfSection,
  PdfHeaderData,
  PdfKpiRowData,
  PdfTableData,
  PdfChartImageData,
  PdfTextBlockData,
  PdfSpacerData,
  PdfSummaryBoxData,
  PdfProgressBarData,
  PdfDividerData,
  PdfTwoColumnKpiData,
} from '../models/pdf.model';
type RGB = [number, number, number];
type PdfExportClave = ModuloClave | 'settings' | string;

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 18;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const FOOTER_HEIGHT = 16;

const COLORS = {
  // Core brand
  gold: [255, 216, 169] as RGB,
  goldDark: [235, 169, 78] as RGB,
  goldSubtle: [255, 232, 204] as RGB,

  // Backgrounds
  pageBg: [12, 12, 14] as RGB,
  cardBg: [22, 22, 26] as RGB,
  cardBgElevated: [30, 30, 36] as RGB,
  rowAlt: [18, 18, 22] as RGB,

  // Text
  text: [245, 245, 245] as RGB,
  textSecondary: [180, 180, 185] as RGB,
  textMuted: [120, 120, 128] as RGB,
  white: [255, 255, 255] as RGB,

  // Borders & lines
  cardBorder: [55, 50, 40] as RGB,
  goldBorder: [100, 85, 55] as RGB,
  divider: [40, 40, 45] as RGB,
  rowSeparator: [35, 35, 40] as RGB,

  // Table
  tableHeaderBg: [235, 169, 78] as RGB,
  tableHeaderText: [15, 12, 8] as RGB,

  // Semantic
  green: [16, 185, 129] as RGB,
  red: [244, 63, 94] as RGB,
  purple: [139, 92, 246] as RGB,
  blue: [59, 130, 246] as RGB,
};

const MINIMAL_COLORS = {
  pageBg: [255, 255, 255] as RGB,
  text: [17, 24, 39] as RGB,
  textSecondary: [75, 85, 99] as RGB,
  textMuted: [120, 120, 128] as RGB,
  heading: [17, 24, 39] as RGB,
  border: [209, 213, 219] as RGB,
  divider: [229, 231, 235] as RGB,
  cardBg: [255, 255, 255] as RGB,
  cardAccent: [235, 169, 78] as RGB,  // solo para progress bar fill
  rowAlt: [249, 250, 251] as RGB,
  tableHeaderBg: [243, 244, 246] as RGB,
};

@Injectable({ providedIn: 'root' })
export class ExportPdfService {
  private cursorY = MARGIN;
  private currentModuleName = '';
  private isMinimalStyle = true;
  private logo?: Promise<string | null>;

  async exportSnapshotToPdf(clave: PdfExportClave, sections: PdfSection[]): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const logoDataUrl = await this.cargarLogo();
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    this.cursorY = MARGIN;
    this.currentModuleName = '';
    this.isMinimalStyle = true;
    this.renderBackground(doc);

    for (const section of sections) {
      this.renderSection(doc, section, logoDataUrl);
    }

    this.renderFooter(doc, logoDataUrl);

    const fecha = new Date().toISOString().split('T')[0];
    doc.save(`honeybalance-${clave}-${fecha}.pdf`);
  }

  private cargarLogo(): Promise<string | null> {
    return (this.logo ??= fetch('/pdf-logo.png')
      .then((respuesta) => (respuesta.ok ? respuesta.blob() : Promise.reject(respuesta.status)))
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const lector = new FileReader();
            lector.onload = () => resolve(lector.result as string);
            lector.onerror = () => reject(lector.error);
            lector.readAsDataURL(blob);
          }),
      )
      .catch(() => {
        // Sin logo el PDF se genera igual; se reintenta en la siguiente exportación.
        this.logo = undefined;
        return null;
      }));
  }

  async exportModuleToPdf(
    clave: PdfExportClave,
    sections: PdfSection[],
    chartEl?: HTMLCanvasElement | SVGElement,
  ): Promise<void> {
    if (chartEl) {
      let imageDataUrl: string;
      let width: number;
      let height: number;

      if (chartEl instanceof HTMLCanvasElement) {
        imageDataUrl = chartEl.toDataURL('image/png');
        width = chartEl.width;
        height = chartEl.height;
      } else {
        imageDataUrl = await this.svgToDataUrl(chartEl);
        width = chartEl.clientWidth || 600;
        height = chartEl.clientHeight || 300;
      }

      sections.push({
        type: 'chart-image',
        data: { imageDataUrl, width, height } as PdfChartImageData,
      });
    }

    await this.exportSnapshotToPdf(clave, sections);
  }

  // ── Background ──────────────────────────────────────────────────────

  private renderBackground(doc: jsPDF): void {
    if (this.isMinimalStyle) {
      doc.setFillColor(...MINIMAL_COLORS.pageBg);
      doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');
      return;
    }

    doc.setFillColor(...COLORS.pageBg);
    doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');

    const gState = this.getGState(doc);
    if (gState) {
      // Large decorative circle - upper right
      this.withOpacity(doc, gState, 0.03, () => {
        doc.setFillColor(...COLORS.gold);
        doc.circle(PAGE_WIDTH - 15, 25, 50, 'F');
      });

      // Smaller decorative circle - upper right
      this.withOpacity(doc, gState, 0.05, () => {
        doc.setFillColor(...COLORS.gold);
        doc.circle(PAGE_WIDTH - 30, 50, 20, 'F');
      });

      // Bottom-right corner ornament
      this.withOpacity(doc, gState, 0.02, () => {
        doc.setFillColor(...COLORS.gold);
        doc.circle(PAGE_WIDTH - 10, PAGE_HEIGHT - 25, 25, 'F');
      });
    }

    // Top-edge gold accent
    doc.setDrawColor(...COLORS.goldDark);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, 5, MARGIN + 25, 5);
  }

  // ── Section dispatcher ──────────────────────────────────────────────

  private renderSection(doc: jsPDF, section: PdfSection, logoDataUrl: string | null = null): void {
    switch (section.type) {
      case 'header':
        this.renderHeader(doc, section.data as PdfHeaderData, logoDataUrl);
        break;
      case 'kpi-row':
        this.renderKpiRow(doc, section.data as PdfKpiRowData);
        break;
      case 'table':
        this.renderTable(doc, section.data as PdfTableData);
        break;
      case 'chart-image':
        this.renderChartImage(doc, section.data as PdfChartImageData);
        break;
      case 'text-block':
        this.renderTextBlock(doc, section.data as PdfTextBlockData);
        break;
      case 'spacer':
        this.cursorY += (section.data as PdfSpacerData).height;
        break;
      case 'summary-box':
        this.renderSummaryBox(doc, section.data as PdfSummaryBoxData);
        break;
      case 'progress-bar':
        this.renderProgressBar(doc, section.data as PdfProgressBarData);
        break;
      case 'divider':
        this.renderDivider(doc, section.data as PdfDividerData);
        break;
      case 'two-column-kpi':
        this.renderTwoColumnKpi(doc, section.data as PdfTwoColumnKpiData);
        break;
    }
  }

  // ── Header ──────────────────────────────────────────────────────────

  private renderHeader(doc: jsPDF, data: PdfHeaderData, logoDataUrl: string | null = null): void {
    if (this.isMinimalStyle) {
      // Drop shape in PNG is taller than wide (~0.86 ratio); wider box makes it look round
      const logoW = 25;
      const logoH = 18;
      const blockH = 22;
      const textX = MARGIN + logoW + 4;
      const logoY = this.cursorY + (blockH - logoH) / 2;  // vertically centered

      this.checkPageBreak(doc, blockH + 10);
      this.currentModuleName = data.entornoNombre;

      if (logoDataUrl) {
        try {
          doc.addImage(logoDataUrl, 'PNG', MARGIN, logoY, logoW, logoH);
        } catch { /* skip */ }
      }

      // Date — top right
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MINIMAL_COLORS.textSecondary);
      doc.text(data.fecha, PAGE_WIDTH - MARGIN, this.cursorY + 5, { align: 'right' });

      // Title — vertically centered in logo block
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(...MINIMAL_COLORS.heading);
      doc.text(data.entornoNombre, textX, this.cursorY + 11);

      // Subtitle — below title
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MINIMAL_COLORS.textSecondary);
      doc.text('Informe personal de HoneyBalance', textX, this.cursorY + 18);

      this.cursorY += blockH;
      doc.setDrawColor(...MINIMAL_COLORS.divider);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, this.cursorY, PAGE_WIDTH - MARGIN, this.cursorY);
      this.cursorY += 8;
      return;
    }

    this.checkPageBreak(doc, 42);

    const logoSize = 14;
    this.currentModuleName = data.entornoNombre;

    // Logo
    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, 'PNG', MARGIN, this.cursorY, logoSize, logoSize);
      } catch {
        doc.setFillColor(...COLORS.gold);
        doc.roundedRect(MARGIN, this.cursorY, logoSize, logoSize, 3, 3, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.pageBg);
        doc.text('HB', MARGIN + logoSize / 2, this.cursorY + 8, { align: 'center' });
      }
    } else {
      doc.setFillColor(...COLORS.gold);
      doc.roundedRect(MARGIN, this.cursorY, logoSize, logoSize, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.pageBg);
      doc.text('HB', MARGIN + logoSize / 2, this.cursorY + 8, { align: 'center' });
    }

    const textX = MARGIN + logoSize + 5;

    // Brand - small, letter-spaced, uppercase
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.gold);
    doc.text('HONEYBALANCE', textX, this.cursorY + 5);

    // Module name - dominant
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...COLORS.white);
    doc.text(data.entornoNombre, textX, this.cursorY + 14);

    // Tagline
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.textSecondary);
    doc.text('Reporte generado desde tu entorno personal', textX, this.cursorY + 20);

    // Date - right aligned
    doc.text(data.fecha, PAGE_WIDTH - MARGIN, this.cursorY + 20, { align: 'right' });

    this.cursorY += logoSize + 8;

    // Dual-line divider
    doc.setDrawColor(...COLORS.divider);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, this.cursorY, PAGE_WIDTH - MARGIN, this.cursorY);
    doc.setDrawColor(...COLORS.goldDark);
    doc.setLineWidth(0.6);
    doc.line(MARGIN, this.cursorY, MARGIN + 40, this.cursorY);

    this.cursorY += 14;
  }

  // ── KPI Row ─────────────────────────────────────────────────────────

  private renderKpiRow(doc: jsPDF, data: PdfKpiRowData): void {
    if (this.isMinimalStyle) {
      const count = data.items.length;
      const itemWidth = CONTENT_WIDTH / count;
      const blockH = 20;

      this.checkPageBreak(doc, blockH + 6);

      data.items.forEach((item, i) => {
        const x = MARGIN + i * itemWidth;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...MINIMAL_COLORS.textMuted);
        doc.text(item.label, x + 3, this.cursorY + 5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(...MINIMAL_COLORS.text);
        doc.text(item.value, x + 3, this.cursorY + 13);

        if (i < count - 1) {
          doc.setDrawColor(...MINIMAL_COLORS.divider);
          doc.setLineWidth(0.2);
          doc.line(MARGIN + (i + 1) * itemWidth, this.cursorY + 1, MARGIN + (i + 1) * itemWidth, this.cursorY + 16);
        }
      });

      doc.setDrawColor(...MINIMAL_COLORS.divider);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, this.cursorY + blockH, PAGE_WIDTH - MARGIN, this.cursorY + blockH);

      this.cursorY += blockH + 6;
      return;
    }

    const count = data.items.length;
    const gap = 5;
    const cardWidth = (CONTENT_WIDTH - (count - 1) * gap) / count;
    const cardHeight = 30;
    const borderRadius = 3;
    const accentWidth = 2;

    this.checkPageBreak(doc, cardHeight + 8);

    data.items.forEach((item, i) => {
      const x = MARGIN + i * (cardWidth + gap);
      const bg = item.highlight ? COLORS.cardBgElevated : COLORS.cardBg;
      const accentColor = item.highlight ? COLORS.gold : COLORS.goldDark;

      // Card border (slightly larger rect behind)
      doc.setFillColor(...COLORS.cardBorder);
      doc.roundedRect(
        x - 0.3,
        this.cursorY - 0.3,
        cardWidth + 0.6,
        cardHeight + 0.6,
        borderRadius,
        borderRadius,
        'F',
      );

      // Card background
      doc.setFillColor(...bg);
      doc.roundedRect(x, this.cursorY, cardWidth, cardHeight, borderRadius, borderRadius, 'F');

      // Left accent bar
      doc.setFillColor(...accentColor);
      doc.rect(x, this.cursorY + 2, accentWidth, cardHeight - 4, 'F');

      // Label - uppercase
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.textMuted);
      doc.text(item.label.toUpperCase(), x + accentWidth + 5, this.cursorY + 12);

      // Value
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(item.highlight ? 15 : 14);
      doc.setTextColor(...(item.highlight ? COLORS.gold : COLORS.white));
      doc.text(item.value, x + accentWidth + 5, this.cursorY + 24);
    });

    this.cursorY += cardHeight + 8;
  }

  // ── Table ───────────────────────────────────────────────────────────

  private renderTable(doc: jsPDF, data: PdfTableData): void {
    if (this.isMinimalStyle) {
      const rowHeight = 8;
      const headerHeight = 8;
      const titleHeight = data.title ? 10 : 0;
      const totalNeeded = headerHeight + data.rows.length * rowHeight + titleHeight + 6;

      this.checkPageBreak(doc, Math.min(totalNeeded, 55));

      if (data.title) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(...MINIMAL_COLORS.heading);
        doc.text(data.title, MARGIN, this.cursorY + 6);
        this.cursorY += 10;
      }

      const colCount = data.headers.length;
      const colPositions = this.computeColumnPositions(data.columnWidths, colCount);

      doc.setFillColor(...MINIMAL_COLORS.tableHeaderBg);
      doc.setDrawColor(...MINIMAL_COLORS.border);
      doc.setLineWidth(0.2);
      doc.rect(MARGIN, this.cursorY, CONTENT_WIDTH, headerHeight, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...MINIMAL_COLORS.heading);
      data.headers.forEach((header, i) => {
        doc.text(header, MARGIN + colPositions[i] + 3, this.cursorY + 5.5);
      });

      this.cursorY += headerHeight;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      data.rows.forEach((row, rowIdx) => {
        this.checkPageBreak(doc, rowHeight);
        if (rowIdx % 2 === 1) {
          doc.setFillColor(...MINIMAL_COLORS.rowAlt);
          doc.rect(MARGIN, this.cursorY, CONTENT_WIDTH, rowHeight, 'F');
        }

        row.forEach((cell, colIdx) => {
          const colWidth = (colPositions[colIdx + 1] ?? CONTENT_WIDTH) - colPositions[colIdx];
          const maxWidth = colWidth - 6;
          const text = doc.splitTextToSize(cell, maxWidth)[0] || '';
          doc.setTextColor(...MINIMAL_COLORS.textSecondary);
          doc.text(text, MARGIN + colPositions[colIdx] + 3, this.cursorY + 5.4);
        });

        doc.setDrawColor(...MINIMAL_COLORS.divider);
        doc.setLineWidth(0.15);
        doc.line(MARGIN, this.cursorY + rowHeight, MARGIN + CONTENT_WIDTH, this.cursorY + rowHeight);
        this.cursorY += rowHeight;
      });

      this.cursorY += 5;
      return;
    }

    const rowHeight = 10;
    const headerHeight = 11;
    const totalNeeded = headerHeight + data.rows.length * rowHeight + (data.title ? 16 : 0);

    this.checkPageBreak(doc, Math.min(totalNeeded, 50));

    // Title with decorative dot
    if (data.title) {
      doc.setFillColor(...COLORS.goldDark);
      doc.circle(MARGIN + 1, this.cursorY + 6, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...COLORS.gold);
      doc.text(data.title, MARGIN + 5, this.cursorY + 8);
      this.cursorY += 16;
    }

    const colCount = data.headers.length;

    // Compute column positions based on weights or equal distribution
    const colPositions = this.computeColumnPositions(data.columnWidths, colCount);

    // Header row with rounded top corners
    doc.setFillColor(...COLORS.tableHeaderBg);
    doc.roundedRect(MARGIN, this.cursorY, CONTENT_WIDTH, headerHeight, 2.5, 2.5, 'F');
    doc.rect(MARGIN, this.cursorY + headerHeight - 2.5, CONTENT_WIDTH, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.tableHeaderText);

    data.headers.forEach((header, i) => {
      doc.text(header.toUpperCase(), MARGIN + colPositions[i] + 5, this.cursorY + 7.5);
    });

    this.cursorY += headerHeight;

    // Data rows
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);

    data.rows.forEach((row, rowIdx) => {
      this.checkPageBreak(doc, rowHeight);

      // Alternating row fill
      if (rowIdx % 2 === 0) {
        doc.setFillColor(...COLORS.rowAlt);
        doc.rect(MARGIN, this.cursorY, CONTENT_WIDTH, rowHeight, 'F');
      }

      row.forEach((cell, colIdx) => {
        const colWidth = (colPositions[colIdx + 1] ?? CONTENT_WIDTH) - colPositions[colIdx];
        const maxWidth = colWidth - 10;
        const text = doc.splitTextToSize(cell, maxWidth)[0] || '';

        // First column gets brighter text
        doc.setTextColor(...(colIdx === 0 ? COLORS.text : COLORS.textSecondary));
        doc.text(text, MARGIN + colPositions[colIdx] + 5, this.cursorY + 7);
      });

      this.cursorY += rowHeight;
    });

    // Table bottom cap
    doc.setDrawColor(...COLORS.divider);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, this.cursorY, MARGIN + CONTENT_WIDTH, this.cursorY);

    this.cursorY += 8;
  }

  // ── Chart Image ─────────────────────────────────────────────────────

  private renderChartImage(doc: jsPDF, data: PdfChartImageData): void {
    if (this.isMinimalStyle) {
      const maxWidth = CONTENT_WIDTH - 12;
      const ratio = data.height / data.width;
      const imgWidth = maxWidth;
      const imgHeight = Math.min(maxWidth * ratio, 100);
      const titleHeight = data.caption ? 10 : 0;
      const cardHeight = imgHeight + titleHeight + 10;

      this.checkPageBreak(doc, cardHeight + 6);
      doc.setFillColor(...MINIMAL_COLORS.cardBg);
      doc.setDrawColor(...MINIMAL_COLORS.border);
      doc.setLineWidth(0.2);
      doc.roundedRect(MARGIN, this.cursorY, CONTENT_WIDTH, cardHeight, 2, 2, 'FD');

      let innerY = this.cursorY + 5;
      if (data.caption) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...MINIMAL_COLORS.heading);
        doc.text(data.caption, MARGIN + 4, innerY);
        innerY += titleHeight;
      }

      doc.addImage(data.imageDataUrl, 'PNG', MARGIN + 3, innerY, imgWidth, imgHeight);
      this.cursorY += cardHeight + 6;
      return;
    }

    const maxWidth = CONTENT_WIDTH - 16;
    const ratio = data.height / data.width;
    const imgWidth = maxWidth;
    const imgHeight = maxWidth * ratio;
    const clampedHeight = Math.min(imgHeight, 120);
    const cardPadding = 8;
    const totalCardHeight = clampedHeight + cardPadding * 2 + (data.caption ? 12 : 0) + 8;

    this.checkPageBreak(doc, totalCardHeight + 8);

    // Card wrapper
    doc.setFillColor(...COLORS.cardBg);
    doc.setDrawColor(...COLORS.cardBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(MARGIN, this.cursorY, CONTENT_WIDTH, totalCardHeight, 3, 3, 'FD');

    // Inner shadow
    doc.setDrawColor(...COLORS.divider);
    doc.setLineWidth(0.2);
    doc.line(MARGIN + 2, this.cursorY + 0.5, MARGIN + CONTENT_WIDTH - 2, this.cursorY + 0.5);

    let innerY = this.cursorY + cardPadding;

    if (data.caption) {
      // Decorative dot + caption
      doc.setFillColor(...COLORS.goldDark);
      doc.circle(MARGIN + cardPadding, innerY + 3.5, 0.75, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...COLORS.gold);
      doc.text(data.caption, MARGIN + cardPadding + 3, innerY + 5);
      innerY += 12;
    }

    doc.addImage(data.imageDataUrl, 'PNG', MARGIN + cardPadding, innerY, imgWidth, clampedHeight);

    // Bottom annotation
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.textMuted);
    doc.text(
      'Proyeccion generada automaticamente',
      MARGIN + CONTENT_WIDTH - cardPadding,
      this.cursorY + totalCardHeight - 4,
      { align: 'right' },
    );

    this.cursorY += totalCardHeight + 8;
  }

  // ── Text Block ──────────────────────────────────────────────────────

  private renderTextBlock(doc: jsPDF, data: PdfTextBlockData): void {
    if (this.isMinimalStyle) {
      const sizes = { title: 14, subtitle: 11, body: 9 };
      const fontSize = sizes[data.style];
      this.checkPageBreak(doc, fontSize * 0.7 + 4);

      doc.setFont('helvetica', data.style === 'body' ? 'normal' : 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(
        ...(data.style === 'title'
          ? MINIMAL_COLORS.heading
          : data.style === 'subtitle'
            ? MINIMAL_COLORS.text
            : MINIMAL_COLORS.textSecondary),
      );

      const lines = doc.splitTextToSize(data.text, CONTENT_WIDTH);
      doc.text(lines, MARGIN, this.cursorY + fontSize * 0.35);
      this.cursorY += lines.length * fontSize * 0.45 + 3;
      return;
    }

    const sizes = { title: 18, subtitle: 13, body: 10 };
    const fontSize = sizes[data.style];

    this.checkPageBreak(doc, fontSize * 0.6 + 6);

    if (data.style === 'title') {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(...COLORS.gold);

      const lines = doc.splitTextToSize(data.text, CONTENT_WIDTH);
      doc.text(lines, MARGIN, this.cursorY + fontSize * 0.4);
      this.cursorY += lines.length * fontSize * 0.45 + 2;

      // Decorative underline with fade effect
      doc.setFillColor(...COLORS.goldDark);
      doc.rect(MARGIN, this.cursorY, 20, 0.6, 'F');
      doc.setFillColor(...COLORS.gold);
      doc.rect(MARGIN, this.cursorY, 12, 0.6, 'F');
      this.cursorY += 4;
    } else if (data.style === 'subtitle') {
      // Decorative gold dot
      doc.setFillColor(...COLORS.goldDark);
      doc.circle(MARGIN + 1.5, this.cursorY + fontSize * 0.3, 1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize);
      doc.setTextColor(...COLORS.white);

      const lines = doc.splitTextToSize(data.text, CONTENT_WIDTH - 5);
      doc.text(lines, MARGIN + 5, this.cursorY + fontSize * 0.4);
      this.cursorY += lines.length * fontSize * 0.45 + 4;
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(...COLORS.textSecondary);

      const lines = doc.splitTextToSize(data.text, CONTENT_WIDTH);
      doc.text(lines, MARGIN, this.cursorY + fontSize * 0.4);
      this.cursorY += lines.length * fontSize * 0.5 + 4;
    }
  }

  // ── Summary Box ─────────────────────────────────────────────────────

  private renderSummaryBox(doc: jsPDF, data: PdfSummaryBoxData): void {
    if (this.isMinimalStyle) {
      const boxHeight = data.description ? 22 : 16;
      this.checkPageBreak(doc, boxHeight + 4);

      doc.setDrawColor(...MINIMAL_COLORS.divider);
      doc.setLineWidth(0.5);
      doc.line(MARGIN + 1, this.cursorY + 2, MARGIN + 1, this.cursorY + boxHeight - 2);

      const textX = MARGIN + 5.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...MINIMAL_COLORS.textMuted);
      doc.text(data.label, textX, this.cursorY + 6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...MINIMAL_COLORS.text);
      doc.text(data.value, textX, this.cursorY + 13);

      if (data.description) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...MINIMAL_COLORS.textMuted);
        doc.text(data.description, textX, this.cursorY + 19);
      }

      this.cursorY += boxHeight + 4;
      return;
    }

    const boxHeight = data.description ? 35 : 28;
    const borderRadius = 4;
    const accentWidth = 3;

    this.checkPageBreak(doc, boxHeight + 8);

    const variantColor = this.getVariantColor(data.variant);

    // Background with subtle tint
    const gState = this.getGState(doc);
    if (gState) {
      this.withOpacity(doc, gState, 0.06, () => {
        doc.setFillColor(...variantColor);
        doc.roundedRect(
          MARGIN,
          this.cursorY,
          CONTENT_WIDTH,
          boxHeight,
          borderRadius,
          borderRadius,
          'F',
        );
      });
    }

    // Card base
    doc.setFillColor(...COLORS.cardBg);
    doc.setDrawColor(...COLORS.cardBorder);
    doc.setLineWidth(0.2);
    doc.roundedRect(
      MARGIN,
      this.cursorY,
      CONTENT_WIDTH,
      boxHeight,
      borderRadius,
      borderRadius,
      'FD',
    );

    // Overlay tint
    if (gState) {
      this.withOpacity(doc, gState, 0.08, () => {
        doc.setFillColor(...variantColor);
        doc.roundedRect(
          MARGIN,
          this.cursorY,
          CONTENT_WIDTH,
          boxHeight,
          borderRadius,
          borderRadius,
          'F',
        );
      });
    }

    // Left accent bar
    doc.setFillColor(...variantColor);
    doc.rect(MARGIN, this.cursorY + 3, accentWidth, boxHeight - 6, 'F');

    const textX = MARGIN + accentWidth + 8;

    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.textSecondary);
    doc.text(data.label, textX, this.cursorY + 10);

    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...variantColor);
    doc.text(data.value, textX, this.cursorY + 21);

    // Description
    if (data.description) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.textMuted);
      doc.text(data.description, textX, this.cursorY + 30);
    }

    this.cursorY += boxHeight + 8;
  }

  // ── Progress Bar ────────────────────────────────────────────────────

  private renderProgressBar(doc: jsPDF, data: PdfProgressBarData): void {
    if (this.isMinimalStyle) {
      const totalHeight = 18;
      const barHeight = 3.2;

      this.checkPageBreak(doc, totalHeight + 5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MINIMAL_COLORS.textSecondary);
      doc.text(data.label, MARGIN, this.cursorY + 4.5);

      const pct = Math.min(Math.round(data.progress), 999);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...MINIMAL_COLORS.heading);
      doc.text(`${pct}%`, PAGE_WIDTH - MARGIN, this.cursorY + 4.5, { align: 'right' });

      const barY = this.cursorY + 8;
      doc.setFillColor(...MINIMAL_COLORS.divider);
      doc.roundedRect(MARGIN, barY, CONTENT_WIDTH, barHeight, 1.5, 1.5, 'F');

      const fillWidth = Math.min((data.progress / 100) * CONTENT_WIDTH, CONTENT_WIDTH);
      if (fillWidth > 0) {
        doc.setFillColor(...MINIMAL_COLORS.cardAccent);
        doc.roundedRect(MARGIN, barY, fillWidth, barHeight, 1.5, 1.5, 'F');
      }

      if (data.leftLabel || data.rightLabel) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MINIMAL_COLORS.textMuted);
        if (data.leftLabel) {
          doc.text(data.leftLabel, MARGIN, barY + 5.2);
        }
        if (data.rightLabel) {
          doc.text(data.rightLabel, PAGE_WIDTH - MARGIN, barY + 5.2, { align: 'right' });
        }
      }

      this.cursorY += totalHeight + 5;
      return;
    }

    const totalHeight = 22;
    const barHeight = 4;
    const barRadius = 2;

    this.checkPageBreak(doc, totalHeight + 6);

    // Label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.textSecondary);
    doc.text(data.label, MARGIN, this.cursorY + 5);

    // Percentage - right aligned
    const pct = Math.min(Math.round(data.progress), 999);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const pctColor =
      data.progress >= 100 ? COLORS.green : data.progress < 30 ? COLORS.red : COLORS.gold;
    doc.setTextColor(...pctColor);
    doc.text(`${pct}%`, PAGE_WIDTH - MARGIN, this.cursorY + 5, { align: 'right' });

    const barY = this.cursorY + 10;

    // Bar background
    doc.setFillColor(...COLORS.cardBorder);
    doc.roundedRect(MARGIN, barY, CONTENT_WIDTH, barHeight, barRadius, barRadius, 'F');

    // Bar fill
    const fillWidth = Math.min((data.progress / 100) * CONTENT_WIDTH, CONTENT_WIDTH);
    if (fillWidth > 0) {
      const fillColor =
        data.progress >= 100 ? COLORS.green : data.progress < 30 ? COLORS.red : COLORS.goldDark;
      doc.setFillColor(...fillColor);
      if (fillWidth > barRadius * 2) {
        doc.roundedRect(MARGIN, barY, fillWidth, barHeight, barRadius, barRadius, 'F');
      } else {
        doc.rect(MARGIN, barY, fillWidth, barHeight, 'F');
      }
    }

    // Left/right labels below bar
    if (data.leftLabel || data.rightLabel) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(...COLORS.textMuted);
      if (data.leftLabel) {
        doc.text(data.leftLabel, MARGIN, barY + barHeight + 5);
      }
      if (data.rightLabel) {
        doc.text(data.rightLabel, PAGE_WIDTH - MARGIN, barY + barHeight + 5, { align: 'right' });
      }
    }

    this.cursorY += totalHeight + 6;
  }

  // ── Divider ─────────────────────────────────────────────────────────

  private renderDivider(doc: jsPDF, data: PdfDividerData): void {
    if (this.isMinimalStyle) {
      const totalHeight = 8;
      this.checkPageBreak(doc, totalHeight);

      const lineY = this.cursorY + totalHeight / 2;
      doc.setDrawColor(...MINIMAL_COLORS.divider);
      doc.setLineWidth(0.2);
      doc.line(MARGIN, lineY, PAGE_WIDTH - MARGIN, lineY);

      if (data.label) {
        const textWidth = doc.getTextWidth(data.label) + 5;
        const centerX = PAGE_WIDTH / 2;
        doc.setFillColor(...MINIMAL_COLORS.pageBg);
        doc.rect(centerX - textWidth / 2, lineY - 2.5, textWidth, 5, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...MINIMAL_COLORS.textMuted);
        doc.text(data.label, centerX, lineY + 1.2, { align: 'center' });
      }

      this.cursorY += totalHeight;
      return;
    }

    const totalHeight = 10;
    this.checkPageBreak(doc, totalHeight);

    const lineY = this.cursorY + totalHeight / 2;

    doc.setDrawColor(...COLORS.divider);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, lineY, PAGE_WIDTH - MARGIN, lineY);

    if (data.label) {
      const textWidth = doc.getTextWidth(data.label) + 6;
      const centerX = PAGE_WIDTH / 2;

      // Background rect to "break" the line
      doc.setFillColor(...COLORS.pageBg);
      doc.rect(centerX - textWidth / 2, lineY - 3, textWidth, 6, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.textMuted);
      doc.text(data.label, centerX, lineY + 1.5, { align: 'center' });
    }

    this.cursorY += totalHeight;
  }

  // ── Two Column KPI ──────────────────────────────────────────────────

  private renderTwoColumnKpi(doc: jsPDF, data: PdfTwoColumnKpiData): void {
    if (this.isMinimalStyle) {
      const gap = 10;
      const colWidth = (CONTENT_WIDTH - gap) / 2;
      const itemHeight = 8;
      const maxItems = Math.max(data.left.items.length, data.right.items.length);
      const blockHeight = 10 + maxItems * itemHeight;

      this.checkPageBreak(doc, blockHeight + 6);
      [data.left, data.right].forEach((col, idx) => {
        const x = MARGIN + idx * (colWidth + gap);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...MINIMAL_COLORS.heading);
        doc.text(col.title, x, this.cursorY + 6);

        doc.setDrawColor(...MINIMAL_COLORS.divider);
        doc.setLineWidth(0.2);
        doc.line(x, this.cursorY + 8, x + colWidth, this.cursorY + 8);

        let innerY = this.cursorY + 15;
        col.items.forEach((item) => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(...MINIMAL_COLORS.textMuted);
          doc.text(item.label, x, innerY);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.8);
          doc.setTextColor(...MINIMAL_COLORS.text);
          doc.text(item.value, x + colWidth, innerY, { align: 'right' });
          innerY += itemHeight;
        });
      });

      this.cursorY += blockHeight + 6;
      return;
    }

    const gap = 6;
    const colWidth = (CONTENT_WIDTH - gap) / 2;
    const itemHeight = 10;
    const maxItems = Math.max(data.left.items.length, data.right.items.length);
    const topBorderHeight = 3;
    const titleHeight = 14;
    const badgeHeight = 7;
    const hasBadge = !!data.left.badge || !!data.right.badge;
    const cardHeight =
      topBorderHeight + titleHeight + (hasBadge ? badgeHeight : 0) + maxItems * itemHeight + 6;

    this.checkPageBreak(doc, cardHeight + 8);

    [data.left, data.right].forEach((col, idx) => {
      const x = MARGIN + idx * (colWidth + gap);
      const accentColor = this.getAccentColor(col.accentColor);

      // Card background
      doc.setFillColor(...COLORS.cardBg);
      doc.setDrawColor(...COLORS.cardBorder);
      doc.setLineWidth(0.2);
      doc.roundedRect(x, this.cursorY, colWidth, cardHeight, 3, 3, 'FD');

      // Top color border
      doc.setFillColor(...accentColor);
      doc.rect(x + 3, this.cursorY, colWidth - 6, topBorderHeight, 'F');

      let innerY = this.cursorY + topBorderHeight + 4;

      // Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...COLORS.white);
      doc.text(col.title, x + 8, innerY + 5);
      innerY += titleHeight;

      // Badge
      if (col.badge) {
        const badgeW = doc.getTextWidth(col.badge) + 8;
        doc.setFillColor(...COLORS.green);
        doc.roundedRect(x + 8, innerY - 2, badgeW, 5, 1.5, 1.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.5);
        doc.setTextColor(...COLORS.white);
        doc.text(col.badge, x + 8 + badgeW / 2, innerY + 1.5, { align: 'center' });
        innerY += badgeHeight;
      } else if (hasBadge) {
        innerY += badgeHeight;
      }

      // Items
      col.items.forEach((item) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.textMuted);
        doc.text(item.label, x + 8, innerY + 5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.text);
        doc.text(item.value, x + colWidth - 8, innerY + 5, { align: 'right' });

        innerY += itemHeight;
      });
    });

    this.cursorY += cardHeight + 8;
  }

  // ── Footer ──────────────────────────────────────────────────────────

  private renderFooter(doc: jsPDF, logoDataUrl: string | null = null): void {
    const totalPages = doc.getNumberOfPages();
    const logoMiniSize = 5;

    if (this.isMinimalStyle) {
      const logoSz = 5;
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        const footerY = PAGE_HEIGHT - FOOTER_HEIGHT;

        doc.setDrawColor(...MINIMAL_COLORS.divider);
        doc.setLineWidth(0.2);
        doc.line(MARGIN, footerY, PAGE_WIDTH - MARGIN, footerY);

        if (logoDataUrl) {
          try {
            doc.addImage(logoDataUrl, 'PNG', MARGIN, footerY + 3, logoSz, logoSz);
          } catch { /* skip */ }
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MINIMAL_COLORS.textMuted);
        doc.text('HoneyBalance · Resumen privado', MARGIN + logoSz + 2, footerY + 6.5);
        doc.text(`Página ${i} de ${totalPages}`, PAGE_WIDTH - MARGIN, footerY + 6.5, {
          align: 'right',
        });
      }
      return;
    }

    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);

      const footerY = PAGE_HEIGHT - FOOTER_HEIGHT;

      // Dual-line divider
      doc.setDrawColor(...COLORS.divider);
      doc.setLineWidth(0.15);
      doc.line(MARGIN, footerY, PAGE_WIDTH - MARGIN, footerY);
      doc.setDrawColor(...COLORS.goldDark);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, footerY, MARGIN + 30, footerY);

      // Logo mini
      if (logoDataUrl) {
        try {
          doc.addImage(logoDataUrl, 'PNG', MARGIN, footerY + 3, logoMiniSize, logoMiniSize);
        } catch { /* skip */ }
      }

      // "HoneyBalance" in gold
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.setTextColor(...COLORS.goldDark);
      doc.text('HoneyBalance', MARGIN + logoMiniSize + 2, footerY + 7);

      // Privacy text
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);
      doc.setTextColor(...COLORS.textMuted);
      doc.text('Procesado de forma segura | Datos privados', MARGIN + logoMiniSize + 30, footerY + 7);

      // Page number
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...COLORS.goldDark);
      doc.text(`Pagina ${i} de ${totalPages}`, PAGE_WIDTH - MARGIN, footerY + 7, {
        align: 'right',
      });
    }
  }

  // ── Page break ──────────────────────────────────────────────────────

  private checkPageBreak(doc: jsPDF, neededHeight: number): void {
    if (this.cursorY + neededHeight > PAGE_HEIGHT - MARGIN - FOOTER_HEIGHT) {
      doc.addPage();
      this.cursorY = MARGIN;
      this.renderBackground(doc);

      // Continuation indicator
      if (this.currentModuleName) {
        if (this.isMinimalStyle) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7);
          doc.setTextColor(...MINIMAL_COLORS.textMuted);
          doc.text(`${this.currentModuleName} (continuacion)`, PAGE_WIDTH - MARGIN, MARGIN - 4, {
            align: 'right',
          });
        } else {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(...COLORS.goldDark);
          doc.text(`${this.currentModuleName} (cont.)`, PAGE_WIDTH - MARGIN, MARGIN - 5, {
            align: 'right',
          });

          doc.setDrawColor(...COLORS.goldDark);
          doc.setLineWidth(0.3);
          doc.line(MARGIN, MARGIN - 2, MARGIN + 20, MARGIN - 2);
        }
      }
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────

  private computeColumnPositions(weights: number[] | undefined, colCount: number): number[] {
    if (!weights || weights.length !== colCount) {
      return Array.from({ length: colCount }, (_, i) => (CONTENT_WIDTH / colCount) * i);
    }
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const positions: number[] = [0];
    for (let i = 0; i < colCount - 1; i++) {
      positions.push(positions[i] + (weights[i] / totalWeight) * CONTENT_WIDTH);
    }
    return positions;
  }

  private getVariantColor(variant: string): RGB {
    if (this.isMinimalStyle) {
      switch (variant) {
        case 'positive':
          return [235, 169, 78];
        case 'negative':
          return [244, 190, 137];
        case 'info':
          return [255, 216, 169];
        default:
          return [214, 162, 108];
      }
    }

    switch (variant) {
      case 'positive':
        return COLORS.green;
      case 'negative':
        return COLORS.red;
      case 'info':
        return COLORS.blue;
      default:
        return COLORS.goldDark;
    }
  }

  private getAccentColor(color: string): RGB {
    switch (color) {
      case 'red':
        return COLORS.red;
      case 'blue':
        return COLORS.blue;
      case 'green':
        return COLORS.green;
      case 'purple':
        return COLORS.purple;
      default:
        return COLORS.goldDark;
    }
  }

  private getGState(doc: jsPDF): (new (opts: Record<string, number>) => unknown) | null {
    const g = (doc as never as { GState: new (opts: Record<string, number>) => unknown }).GState;
    return g ?? null;
  }

  private withOpacity(
    doc: jsPDF,
    GState: new (opts: Record<string, number>) => unknown,
    opacity: number,
    fn: () => void,
  ): void {
    const gs = new GState({ opacity });
    (doc as never as { setGState: (g: unknown) => void }).setGState(gs);
    fn();
    const gsReset = new GState({ opacity: 1 });
    (doc as never as { setGState: (g: unknown) => void }).setGState(gsReset);
  }

  private async svgToDataUrl(svgEl: SVGElement): Promise<string> {
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    return new Promise<string>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth * 2;
        canvas.height = img.naturalHeight * 2;
        const ctx = canvas.getContext('2d')!;
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = reject;
      img.src = url;
    });
  }
}
