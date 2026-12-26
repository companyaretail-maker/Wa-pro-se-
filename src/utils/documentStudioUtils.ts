import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  HeadingLevel,
  PageNumber,
  Footer,
  Header,
} from 'docx';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { JurisdictionRecord } from '../data/jurisdictionsData';

export const BLANK_LINE = '__________________________';
export const BLANK_SHORT = '__________________';

export function formatCountyHeading(county?: string): string {
  const cleaned = (county || '').trim().replace(/\s+county$/i, '').toUpperCase();
  return cleaned || BLANK_LINE;
}

export function buildDynamicCourtHeader(options: {
  jurisdiction?: JurisdictionRecord | null;
  county?: string;
  courtLevel?: string;
}): string[] {
  const countyText = formatCountyHeading(options.county);
  const jur = options.jurisdiction;

  if (jur?.state === 'Federal') {
    if (jur.id.includes('9th')) {
      return [
        'UNITED STATES COURT OF APPEALS',
        'FOR THE NINTH CIRCUIT',
      ];
    }
    return [
      'UNITED STATES DISTRICT COURT',
      jur.name.toUpperCase(),
    ];
  }

  if (jur?.state === 'Delaware') {
    return [
      'IN THE COURT OF CHANCERY / SUPERIOR COURT',
      'OF THE STATE OF DELAWARE',
      `IN AND FOR THE COUNTY OF ${countyText}`,
    ];
  }

  if (jur?.tier === 'WA Appellate') {
    if (jur.id.includes('supreme')) {
      return ['IN THE SUPREME COURT OF THE STATE OF WASHINGTON'];
    }
    return [
      'IN THE COURT OF APPEALS OF THE STATE OF WASHINGTON',
      jur.name.toUpperCase(),
    ];
  }

  const level = (options.courtLevel || 'SUPERIOR COURT').toUpperCase();
  return [
    `IN THE ${level} OF THE STATE OF WASHINGTON`,
    `IN AND FOR THE COUNTY OF ${countyText}`,
  ];
}

export function buildBlankCaptionTemplate(options: {
  jurisdiction?: JurisdictionRecord | null;
  county?: string;
  courtLevel?: string;
  documentTitle?: string;
}): string {
  const headerLines = buildDynamicCourtHeader(options);
  const title = (options.documentTitle || '').trim().toUpperCase() || '[DOCUMENT TITLE / MOTION]';
  return [
    ...headerLines,
    '',
    '--------------------------------------------------------------------------------',
    `${BLANK_LINE},             | NO. ${BLANK_SHORT}`,
    `Plaintiff / Petitioner,                |`,
    `                                       | ${title}`,
    `v. / and                               |`,
    `                                       |`,
    `${BLANK_LINE},             |`,
    `Defendant / Respondent.                |`,
    '--------------------------------------------------------------------------------',
    '',
  ].join('\n');
}

export interface WordExportOptions {
  title: string;
  plainText: string;
  fontFamily: string;
  fontSizePt: number;
  lineSpacing: number;
  alignment: 'left' | 'center' | 'right' | 'justify';
  showLineNumbers?: boolean;
}

const ALIGN_MAP = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

/**
 * Generates a native Microsoft Word (.docx) binary Blob using the `docx` library.
 */
export async function exportToDocxBlob(opts: WordExportOptions): Promise<Blob> {
  const lines = opts.plainText.split('\n');
  const halfPoints = Math.round((opts.fontSizePt || 12) * 2);
  const lineTwips = Math.round((opts.lineSpacing || 1.5) * 240);

  const paragraphs = lines.map((line) => {
    const trimmed = line.trim();
    const isHeading =
      trimmed.length > 0 &&
      trimmed.length <= 95 &&
      (trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed));

    return new Paragraph({
      alignment: isHeading && trimmed.startsWith('IN THE ') ? AlignmentType.CENTER : ALIGN_MAP[opts.alignment],
      spacing: {
        line: lineTwips,
        after: 120,
      },
      heading: isHeading && /^([IVX]+\.|IN THE )/.test(trimmed) ? HeadingLevel.HEADING_3 : undefined,
      children: [
        new TextRun({
          text: line,
          font: opts.fontFamily || 'Times New Roman',
          size: halfPoints,
          bold: isHeading,
        }),
      ],
    });
  });

  const doc = new Document({
    creator: 'American Pro Se Builder Document Studio',
    title: opts.title || 'Legal Document',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: opts.title || '',
                    font: opts.fontFamily || 'Times New Roman',
                    size: 18,
                    color: '666666',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Page ',
                    font: opts.fontFamily || 'Times New Roman',
                    size: 18,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: opts.fontFamily || 'Times New Roman',
                    size: 18,
                  }),
                  new TextRun({
                    text: ' of ',
                    font: opts.fontFamily || 'Times New Roman',
                    size: 18,
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: opts.fontFamily || 'Times New Roman',
                    size: 18,
                  }),
                ],
              }),
            ],
          }),
        },
        children: paragraphs,
      },
    ],
  });

  return await Packer.toBlob(doc);
}

/**
 * Converts plain text from the Word editor into a court-formatted GR 14 PDF (with optional 1-28 pleading line numbers).
 */
export async function buildRichTextPdfBytes(opts: {
  title: string;
  plainText: string;
  fontSizePt?: number;
  lineSpacing?: number;
  pleadingPaperLines?: boolean;
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const roman = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const bold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const PAGE_W = 612;
  const PAGE_H = 792;
  const LEFT = opts.pleadingPaperLines ? 86 : 72;
  const RIGHT = PAGE_W - 72;
  const TOP = PAGE_H - 72;
  const BOTTOM = 72;
  const fontSize = Math.max(9, Math.min(18, opts.fontSizePt || 12));
  const lineH = Math.round(fontSize * (opts.lineSpacing || 1.5));

  const drawPleadingGutter = (page: ReturnType<PDFDocument['addPage']>) => {
    if (!opts.pleadingPaperLines) return;
    // Double vertical pleading lines on left (WA GR 14 style)
    page.drawLine({ start: { x: 64, y: BOTTOM }, end: { x: 64, y: TOP }, thickness: 0.6, color: rgb(0.45, 0.45, 0.45) });
    page.drawLine({ start: { x: 68, y: BOTTOM }, end: { x: 68, y: TOP }, thickness: 0.6, color: rgb(0.45, 0.45, 0.45) });
    const step = (TOP - BOTTOM) / 28;
    for (let i = 1; i <= 28; i++) {
      page.drawText(String(i), {
        x: 42,
        y: TOP - i * step + 4,
        size: 9,
        font: roman,
        color: rgb(0.4, 0.4, 0.4),
      });
    }
  };

  let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
  drawPleadingGutter(page);
  let y = TOP - 8;

  const sanitizeForWinAnsi = (str: string) =>
    str
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2022/g, '*')
      .replace(/\u00A7/g, 'Sec.')
      .replace(/[^\x20-\x7E]/g, ' ');

  const wrapParagraph = (paragraph: string, font: typeof roman, maxWidth: number): string[] => {
    const clean = sanitizeForWinAnsi(paragraph);
    if (!clean.trim()) return [''];
    const words = clean.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  for (const rawLine of opts.plainText.split('\n')) {
    const isHeading =
      rawLine.trim().length > 0 &&
      rawLine.trim().length <= 92 &&
      rawLine.trim() === rawLine.trim().toUpperCase() &&
      /[A-Z]/.test(rawLine);
    const font = isHeading ? bold : roman;
    const wrapped = wrapParagraph(rawLine, font, RIGHT - LEFT);
    for (const line of wrapped) {
      if (y < BOTTOM + lineH) {
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        drawPleadingGutter(page);
        y = TOP - 8;
      }
      if (line) {
        page.drawText(line, { x: LEFT, y, size: fontSize, font, color: rgb(0, 0, 0) });
      }
      y -= lineH;
    }
  }

  return await pdfDoc.save();
}

export interface RedactionBox {
  id: string;
  pageNumber: number; // 1-indexed
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface AdobeProTransformOptions {
  batesEnabled: boolean;
  batesPrefix: string;
  batesStartNumber: number;
  batesPadding: number;
  batesPosition: 'bottom-right' | 'bottom-center' | 'top-right';
  includePageNumbers: boolean;
  stampEnabled: boolean;
  stampText: string;
  stampColor: 'red' | 'blue' | 'black' | 'gold';
  stampStyle: 'box-top-right' | 'diagonal-watermark';
  redactionBoxes: RedactionBox[];
  signatureDataUrl?: string | null;
  signaturePage?: number; // 1-indexed, 0 means last page
  signaturePosition?: 'bottom-left' | 'bottom-right' | 'center-bottom';
  signatureLabel?: string;
  rotatePageIndex?: number; // 1-indexed optional
  rotateDegrees?: number;
}

const STAMP_COLORS = {
  red: rgb(0.75, 0.1, 0.1),
  blue: rgb(0.1, 0.25, 0.7),
  black: rgb(0.1, 0.1, 0.1),
  gold: rgb(0.68, 0.48, 0.12),
};

/**
 * Applies Adobe Acrobat Pro style transformations to any PDF byte array via pdf-lib:
 * Bates Numbering, Page Numbers, Stamps/Watermarks, Black-Box Redactions, and PNG E-Signatures.
 */
export async function applyAdobeProToolsToPdf(
  sourceBytes: Uint8Array,
  opts: AdobeProTransformOptions
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;

  let embeddedSig: Awaited<ReturnType<PDFDocument['embedPng']>> | null = null;
  if (opts.signatureDataUrl && opts.signatureDataUrl.startsWith('data:image/png;base64,')) {
    try {
      const base64 = opts.signatureDataUrl.split(',')[1];
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      embeddedSig = await pdfDoc.embedPng(bytes);
    } catch {
      embeddedSig = null;
    }
  }

  pages.forEach((page, idx) => {
    const pageNum = idx + 1;
    const { width, height } = page.getSize();

    // 1. Black-Box Redactions (GR 22 permanent drawRectangle)
    opts.redactionBoxes
      .filter((b) => b.pageNumber === pageNum)
      .forEach((box) => {
        page.drawRectangle({
          x: box.x,
          y: box.y,
          width: box.width,
          height: box.height,
          color: rgb(0, 0, 0),
        });
        if (box.label) {
          page.drawText(box.label.slice(0, 24), {
            x: box.x + 4,
            y: box.y + Math.max(3, box.height / 2 - 3),
            size: 7,
            font: helveticaBold,
            color: rgb(1, 1, 1),
          });
        }
      });

    // 2. Bates Numbering
    if (opts.batesEnabled) {
      const numStr = String(opts.batesStartNumber + idx).padStart(opts.batesPadding || 4, '0');
      const batesText = `${opts.batesPrefix || 'EXH-'}${numStr}`;
      const textWidth = helveticaBold.widthOfTextAtSize(batesText, 9);
      let bx = width - textWidth - 36;
      let by = 24;
      if (opts.batesPosition === 'bottom-center') {
        bx = width / 2 - textWidth / 2;
        by = 24;
      } else if (opts.batesPosition === 'top-right') {
        bx = width - textWidth - 36;
        by = height - 28;
      }
      page.drawText(batesText, {
        x: bx,
        y: by,
        size: 9,
        font: helveticaBold,
        color: rgb(0.1, 0.1, 0.1),
      });
    }

    // 3. Page X of Y Footer
    if (opts.includePageNumbers) {
      const label = `Page ${pageNum} of ${totalPages}`;
      const lw = helvetica.widthOfTextAtSize(label, 8.5);
      page.drawText(label, {
        x: width / 2 - lw / 2,
        y: 14,
        size: 8.5,
        font: helvetica,
        color: rgb(0.35, 0.35, 0.35),
      });
    }

    // 4. Court Stamp / Watermark
    if (opts.stampEnabled && opts.stampText.trim()) {
      const stampColor = STAMP_COLORS[opts.stampColor] || STAMP_COLORS.red;
      const cleanStamp = opts.stampText.trim().toUpperCase().slice(0, 40);
      if (opts.stampStyle === 'diagonal-watermark') {
        page.drawText(cleanStamp, {
          x: width * 0.18,
          y: height * 0.36,
          size: 36,
          font: helveticaBold,
          color: stampColor,
          rotate: degrees(42),
          opacity: 0.25,
        });
      } else {
        const sw = helveticaBold.widthOfTextAtSize(cleanStamp, 11) + 18;
        const sx = width - sw - 28;
        const sy = height - 56;
        page.drawRectangle({
          x: sx,
          y: sy,
          width: sw,
          height: 22,
          borderColor: stampColor,
          borderWidth: 1.5,
          opacity: 0.9,
        });
        page.drawText(cleanStamp, {
          x: sx + 9,
          y: sy + 7,
          size: 11,
          font: helveticaBold,
          color: stampColor,
        });
      }
    }

    // 5. E-Signature Stamp
    const targetSigPage = !opts.signaturePage || opts.signaturePage <= 0 ? totalPages : opts.signaturePage;
    if (embeddedSig && pageNum === targetSigPage) {
      const sigW = 155;
      const sigH = 48;
      let sx = 72;
      if (opts.signaturePosition === 'bottom-right') sx = width - sigW - 72;
      if (opts.signaturePosition === 'center-bottom') sx = width / 2 - sigW / 2;
      const sy = 84;
      page.drawImage(embeddedSig, { x: sx, y: sy, width: sigW, height: sigH });
      page.drawLine({
        start: { x: sx, y: sy - 2 },
        end: { x: sx + sigW, y: sy - 2 },
        thickness: 0.8,
        color: rgb(0.15, 0.15, 0.15),
      });
      if (opts.signatureLabel) {
        page.drawText(opts.signatureLabel.slice(0, 48), {
          x: sx,
          y: sy - 13,
          size: 8.5,
          font: helvetica,
          color: rgb(0.15, 0.15, 0.15),
        });
      }
    }
  });

  return await pdfDoc.save();
}

/**
 * Merges multiple PDF byte arrays into a single court filing packet.
 */
export async function mergePdfByteArrays(files: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const bytes of files) {
    const src = await PDFDocument.load(bytes);
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }
  return await merged.save();
}

/**
 * Extracts selected 1-indexed pages (and optional rotation per page) into a new PDF.
 */
export async function organizePdfPages(
  sourceBytes: Uint8Array,
  keepPagesOneIndexed: number[],
  rotationsByPage: Record<number, number> = {}
): Promise<Uint8Array> {
  const src = await PDFDocument.load(sourceBytes);
  const out = await PDFDocument.create();
  const validIndices = keepPagesOneIndexed
    .map((n) => n - 1)
    .filter((i) => i >= 0 && i < src.getPageCount());
  const copied = await out.copyPages(src, validIndices);
  copied.forEach((p, idx) => {
    const origPageNum = validIndices[idx] + 1;
    const extraRot = rotationsByPage[origPageNum] || 0;
    if (extraRot) {
      p.setRotation(degrees((p.getRotation().angle + extraRot) % 360));
    }
    out.addPage(p);
  });
  return await out.save();
}

/**
 * Scans plain text for Washington GR 22 restricted personal identifiers.
 */
export function scanAndRedactGr22Pii(text: string): {
  redactedText: string;
  matchesFound: number;
} {
  let count = 0;
  let result = text;
  const patterns: Array<{ regex: RegExp; replacement: string }> = [
    { regex: /\b\d{3}-\d{2}-\d{4}\b/g, replacement: '[REDACTED SSN — GR 22]' },
    { regex: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, replacement: '[REDACTED ACCT/CARD — GR 22]' },
    { regex: /\b(?:DOB|Date of Birth)\s*[:#]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/gi, replacement: '[REDACTED DOB — GR 22]' },
    { regex: /\b(?:Account|Acct|Routing)\s*(?:#|No\.?|Number)?\s*[:#]?\s*\d{5,17}\b/gi, replacement: '[REDACTED ACCOUNT — GR 22]' },
  ];

  for (const { regex, replacement } of patterns) {
    result = result.replace(regex, () => {
      count += 1;
      return replacement;
    });
  }

  return { redactedText: result, matchesFound: count };
}
