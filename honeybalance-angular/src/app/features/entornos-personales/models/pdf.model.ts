export type PdfSectionType =
  | 'header'
  | 'kpi-row'
  | 'table'
  | 'chart-image'
  | 'text-block'
  | 'spacer'
  | 'summary-box'
  | 'progress-bar'
  | 'divider'
  | 'two-column-kpi';

export interface PdfSection {
  type: PdfSectionType;
  data:
    | PdfHeaderData
    | PdfKpiRowData
    | PdfTableData
    | PdfChartImageData
    | PdfTextBlockData
    | PdfSpacerData
    | PdfSummaryBoxData
    | PdfProgressBarData
    | PdfDividerData
    | PdfTwoColumnKpiData;
}

export interface PdfHeaderData {
  entornoNombre: string;
  producto: string;
  fecha: string;
}

export interface PdfKpiRowData {
  items: { label: string; value: string; highlight?: boolean }[];
}

export interface PdfTableData {
  headers: string[];
  rows: string[][];
  title?: string;
  columnWidths?: number[];
}

export interface PdfChartImageData {
  imageDataUrl: string;
  width: number;
  height: number;
  caption?: string;
}

export interface PdfTextBlockData {
  text: string;
  style: 'title' | 'subtitle' | 'body';
}

export interface PdfSpacerData {
  height: number;
}

export interface PdfSummaryBoxData {
  label: string;
  value: string;
  variant: 'positive' | 'negative' | 'neutral' | 'info';
  description?: string;
}

export interface PdfProgressBarData {
  label: string;
  progress: number;
  leftLabel?: string;
  rightLabel?: string;
}

export interface PdfDividerData {
  label?: string;
}

export interface PdfTwoColumnKpiData {
  left: {
    title: string;
    accentColor: 'red' | 'blue' | 'gold' | 'green' | 'purple';
    badge?: string;
    items: { label: string; value: string }[];
  };
  right: {
    title: string;
    accentColor: 'red' | 'blue' | 'gold' | 'green' | 'purple';
    badge?: string;
    items: { label: string; value: string }[];
  };
}
