export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_OCR_PDF_PAGES = 10;

export const SUPPORTED_FILE_ACCEPT = [
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
  '.csv',
  '.tsv',
  '.json',
  '.rtf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.bmp',
  '.tiff',
  '.tif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/rtf',
  'text/rtf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/tiff',
].join(',');

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatFileKindLabel(fileName: string): string {
  const ext = getExtension(fileName).toUpperCase();
  if (ext === 'JPEG') return 'JPG';
  return ext || 'FILE';
}

export interface ExtractedDocument {
  text: string;
  fileName: string;
  suggestedTitle: string;
  method: string;
  pageCount?: number;
  warning?: string;
}

export type DocumentKind = 'text' | 'rtf' | 'pdf' | 'docx' | 'doc' | 'image' | 'unsupported';

const TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv', 'tsv', 'json', 'log']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff', 'tif']);

function getExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function detectDocumentKind(file: File): DocumentKind {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (
    ext === 'docx' ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (ext === 'doc' || mime === 'application/msword') return 'doc';
  if (ext === 'rtf' || mime === 'application/rtf' || mime === 'text/rtf') return 'rtf';
  if (ext === 'svg' || mime === 'image/svg+xml') return 'unsupported';
  if (IMAGE_EXTENSIONS.has(ext) || (mime.startsWith('image/') && mime !== 'image/svg+xml')) {
    return 'image';
  }
  if (
    TEXT_EXTENSIONS.has(ext) ||
    mime.startsWith('text/') ||
    mime === 'application/json'
  ) {
    return 'text';
  }

  return 'unsupported';
}

function sanitizeExtractedText(raw: string): string {
  return raw
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function stripRtfControlWords(rtf: string): string {
  // Handle basic RTF escapes and paragraphs without interpreting markup
  let out = rtf;
  // Remove common non-text destinations (fonttbl, colortbl, stylesheet, info, pict)
  out = out.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|xmlnstbl|listtable|listoverridetable|rsidtbl)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/gi, '');
  // Replace line/paragraph controls
  out = out.replace(/\\(?:par|line)\b\s?/g, '\n');
  out = out.replace(/\\tab\b\s?/g, '\t');
  // Decode hex escapes like \'92
  out = out.replace(/\\'([0-9a-fA-F]{2})/g, (_, hex: string) => {
    const code = parseInt(hex, 16);
    if (code === 0x91 || code === 0x92) return "'";
    if (code === 0x93 || code === 0x94) return '"';
    if (code === 0x96 || code === 0x97) return '-';
    return code >= 32 && code <= 126 ? String.fromCharCode(code) : ' ';
  });
  // Decode unicode escapes like \u8217?
  out = out.replace(/\\u(-?\d+)\??/g, (_, dec: string) => {
    let code = parseInt(dec, 10);
    if (code < 0) code += 65536;
    return code >= 32 && code <= 65535 ? String.fromCharCode(code) : '';
  });
  // Drop remaining control words and braces
  out = out.replace(/\\[a-zA-Z]+-?\d*\s?/g, '');
  out = out.replace(/\\([\\{}])/g, '$1');
  out = out.replace(/[{}]/g, '');
  return sanitizeExtractedText(out);
}

function extractTextFromHtmlString(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('script, style, noscript').forEach((node) => node.remove());
  return sanitizeExtractedText(doc.body?.textContent || '');
}

function isZipHeader(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05);
}

function extractLegacyDocText(bytes: Uint8Array): string {
  // Check if file is actually RTF or HTML saved with a .doc extension
  const headText = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(bytes.length, 512))).trimStart();
  if (headText.startsWith('{\\rtf')) {
    const fullText = new TextDecoder('latin1').decode(bytes);
    return stripRtfControlWords(fullText);
  }
  if (/^<(?:!doctype|html|xml|w:|o:)/i.test(headText)) {
    const fullText = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return extractTextFromHtmlString(fullText);
  }

  // Fallback for binary OLE2 .doc files: extract contiguous printable ASCII runs
  // and UTF-16LE text runs (skipping OLE headers / binary blobs).
  const chunks: string[] = [];
  let asciiBuf = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === 13 || b === 10) {
      if (asciiBuf.length >= 16) chunks.push(asciiBuf);
      asciiBuf = '';
    } else if (b >= 32 && b <= 126) {
      asciiBuf += String.fromCharCode(b);
    } else if (b === 9) {
      asciiBuf += ' ';
    } else {
      if (asciiBuf.length >= 24) chunks.push(asciiBuf);
      asciiBuf = '';
    }
  }
  if (asciiBuf.length >= 16) chunks.push(asciiBuf);

  const filtered = chunks
    .map((s) => s.trim())
    .filter((s) => {
      if (s.length < 16) return false;
      // Exclude common Word metadata/font table noise
      if (/^(?:Microsoft|Normal\.dotm?|Times New Roman|Calibri|Root Entry|WordDocument|SummaryInformation|CompObj|bjbj)/i.test(s)) {
        return false;
      }
      const letterRatio = (s.match(/[A-Za-z]/g)?.length || 0) / s.length;
      const spaceCount = (s.match(/ /g)?.length || 0);
      return letterRatio >= 0.55 && spaceCount >= 2;
    });

  return sanitizeExtractedText(filtered.join('\n\n'));
}

async function getMammothExtractRawText(): Promise<
  (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>
> {
  const mod = (await import('mammoth')) as unknown as {
    extractRawText?: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    default?: {
      extractRawText?: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    };
  };
  const fn = mod.extractRawText ?? mod.default?.extractRawText;
  if (typeof fn !== 'function') {
    throw new Error('Local Word (.docx) extractor failed to load. Please refresh and try again.');
  }
  return fn;
}

async function runOcrOnSources(
  sources: Array<{ image: HTMLCanvasElement | File; label: string }>,
  onProgress?: (status: string) => void
): Promise<string> {
  const tesseractMod = (await import('tesseract.js')) as unknown as {
    createWorker?: typeof import('tesseract.js').createWorker;
    default?: {
      createWorker?: typeof import('tesseract.js').createWorker;
    };
  };
  const createWorker = tesseractMod.createWorker ?? tesseractMod.default?.createWorker;
  if (typeof createWorker !== 'function') {
    throw new Error('Local OCR engine failed to load. Please refresh and try again.');
  }

  let activeLabel = sources[0]?.label || 'document';
  onProgress?.(`Initializing local OCR engine for ${activeLabel}…`);

  let worker: import('tesseract.js').Worker;
  try {
    worker = await createWorker('eng', 1, {
      logger: (msg) => {
        if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
          const pct = Math.round(msg.progress * 100);
          onProgress?.(`Running local OCR on ${activeLabel} (${pct}%)…`);
        } else if (msg.status === 'loading language traineddata') {
          onProgress?.('Loading English OCR language model…');
        }
      },
    });
  } catch {
    throw new Error(
      'Could not initialize the OCR engine for image text recognition. Check your internet connection for the one-time language model download, or upload a PDF/DOCX/TXT file.'
    );
  }

  try {
    const pageTexts: string[] = [];
    for (let i = 0; i < sources.length; i++) {
      const source = sources[i];
      activeLabel = source.label;
      onProgress?.(`Running local OCR on ${source.label}…`);
      const { data } = await worker.recognize(source.image);
      const cleaned = sanitizeExtractedText(data.text || '');
      if (cleaned) {
        pageTexts.push(
          sources.length > 1 ? `--- Page ${i + 1} ---\n${cleaned}` : cleaned
        );
      }
    }
    return sanitizeExtractedText(pageTexts.join('\n\n'));
  } finally {
    await worker.terminate().catch(() => {});
  }
}

async function extractPdfText(
  file: File,
  onProgress?: (status: string) => void
): Promise<ExtractedDocument> {
  onProgress?.('Loading local PDF parser…');
  const [pdfjsLib, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  let pdfDoc;
  try {
    pdfDoc = await loadingTask.promise;
  } catch (err) {
    await loadingTask.destroy().catch(() => {});
    const errName = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
    if (errName === 'PasswordException') {
      throw new Error('This PDF is password-protected. Please remove the password and upload again.');
    }
    throw new Error('Could not read this PDF file. Please verify it is not corrupted.');
  }

  try {
    const totalPages = pdfDoc.numPages;
    const textPages: string[] = [];

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.(`Extracting PDF text (page ${pageNum} of ${totalPages})…`);
      const page = await pdfDoc.getPage(pageNum);
      const content = await page.getTextContent();

      let pageText = '';
      let lastY: number | null = null;
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const str = item.str;
        const y = Array.isArray(item.transform) ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 6 && !pageText.endsWith('\n')) {
          pageText += '\n';
        }
        pageText += str;
        if (item.hasEOL) {
          pageText += '\n';
        } else if (str && !str.endsWith(' ')) {
          pageText += ' ';
        }
        lastY = y;
      }

      const cleaned = sanitizeExtractedText(pageText);
      if (cleaned) {
        textPages.push(totalPages > 1 ? `--- Page ${pageNum} ---\n${cleaned}` : cleaned);
      }
    }

    const combinedText = sanitizeExtractedText(textPages.join('\n\n'));
    if (combinedText.replace(/\s/g, '').length >= 25) {
      return {
        text: combinedText,
        fileName: file.name,
        suggestedTitle: file.name.replace(/\.[^.]+$/, ''),
        method: 'Local PDF text layer',
        pageCount: totalPages,
      };
    }

    // Scanned / image-only PDF fallback: render pages to canvas and run local OCR
    const pagesToOcr = Math.min(totalPages, MAX_OCR_PDF_PAGES);
    const canvasSources: Array<{ image: HTMLCanvasElement; label: string }> = [];

    for (let pageNum = 1; pageNum <= pagesToOcr; pageNum++) {
      onProgress?.(`Preparing scanned PDF page ${pageNum} of ${pagesToOcr} for OCR…`);
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, viewport }).promise;
      canvasSources.push({
        image: canvas,
        label: `PDF page ${pageNum} of ${pagesToOcr}`,
      });
    }

    if (canvasSources.length === 0) {
      throw new Error('Could not render PDF pages for OCR.');
    }

    const ocrText = await runOcrOnSources(canvasSources, onProgress);
    if (!ocrText) {
      throw new Error('No readable text was found in this PDF. Try uploading a higher-resolution scan or plain text file.');
    }

    return {
      text: ocrText,
      fileName: file.name,
      suggestedTitle: file.name.replace(/\.[^.]+$/, ''),
      method: 'Local OCR on scanned PDF',
      pageCount: totalPages,
      warning:
        totalPages > MAX_OCR_PDF_PAGES
          ? `OCR processed the first ${MAX_OCR_PDF_PAGES} of ${totalPages} pages to keep your browser responsive. Review the extracted text before saving.`
          : 'This PDF appeared to be scanned/image-only and was read via local OCR. Please review for any minor scan typos before saving.',
    };
  } finally {
    await loadingTask.destroy().catch(() => {});
  }
}

async function extractDocxText(
  file: File,
  onProgress?: (status: string) => void
): Promise<ExtractedDocument> {
  onProgress?.('Extracting Word (.docx) document locally…');
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!isZipHeader(bytes)) {
    // Some users rename .doc/.rtf/.txt files to .docx — handle gracefully
    const fallbackText = extractLegacyDocText(bytes);
    if (fallbackText.length >= 20) {
      return {
        text: fallbackText,
        fileName: file.name,
        suggestedTitle: file.name.replace(/\.[^.]+$/, ''),
        method: 'Local fallback text extraction',
        warning: 'This file did not match standard .docx formatting, so text was recovered with a fallback reader. Please review carefully.',
      };
    }
    throw new Error('This .docx file appears invalid or password-protected. Please save an unprotected .docx or .pdf copy.');
  }

  const extractRawText = await getMammothExtractRawText();
  try {
    const result = await extractRawText({ arrayBuffer: buffer });
    const cleaned = sanitizeExtractedText(result.value || '');
    if (!cleaned) {
      throw new Error('No readable text was found inside this Word document.');
    }
    return {
      text: cleaned,
      fileName: file.name,
      suggestedTitle: file.name.replace(/\.[^.]+$/, ''),
      method: 'Local Word (.docx) extraction',
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('No readable text')) {
      throw err;
    }
    throw new Error('Unable to extract text from this .docx document. Please verify it is not encrypted or corrupted.');
  }
}

export async function extractTextFromFile(
  file: File,
  onProgress?: (status: string) => void
): Promise<ExtractedDocument> {
  if (!file) {
    throw new Error('No file was selected.');
  }
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 25 MB local upload limit. Please compress or split the document.');
  }

  const kind = detectDocumentKind(file);
  const suggestedTitle = file.name.replace(/\.[^.]+$/, '') || 'Imported Contract';

  switch (kind) {
    case 'text': {
      onProgress?.(`Reading ${file.name} locally…`);
      const text = sanitizeExtractedText(await file.text());
      if (!text) {
        throw new Error('This text file contains no readable content.');
      }
      return {
        text,
        fileName: file.name,
        suggestedTitle,
        method: 'Local text reader',
      };
    }

    case 'rtf': {
      onProgress?.(`Reading Rich Text (${file.name}) locally…`);
      const raw = await file.text();
      const text = stripRtfControlWords(raw);
      if (!text) {
        throw new Error('No readable text was found in this RTF document.');
      }
      return {
        text,
        fileName: file.name,
        suggestedTitle,
        method: 'Local RTF extraction',
      };
    }

    case 'pdf':
      return extractPdfText(file, onProgress);

    case 'docx':
      return extractDocxText(file, onProgress);

    case 'doc': {
      onProgress?.(`Extracting legacy Word (.doc) document locally…`);
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      // In case a .docx file was renamed to .doc
      if (isZipHeader(bytes)) {
        const extractRawText = await getMammothExtractRawText();
        const result = await extractRawText({ arrayBuffer: buffer });
        const cleaned = sanitizeExtractedText(result.value || '');
        if (cleaned) {
          return {
            text: cleaned,
            fileName: file.name,
            suggestedTitle,
            method: 'Local Word extraction',
          };
        }
      }
      const extracted = extractLegacyDocText(bytes);
      if (!extracted || extracted.replace(/\s/g, '').length < 20) {
        throw new Error(
          'Could not cleanly extract text from this legacy binary .doc file. Please re-save it as .docx, .pdf, or .txt in Word and upload again.'
        );
      }
      return {
        text: extracted,
        fileName: file.name,
        suggestedTitle,
        method: 'Local legacy .doc recovery',
        warning:
          'Legacy binary .doc files can contain formatting artifacts. Please review the extracted text below (or re-save as .docx / .pdf for best accuracy).',
      };
    }

    case 'image': {
      const ext = getExtension(file.name);
      if (ext === 'heic' || ext === 'heif') {
        throw new Error(
          'HEIC/HEIF photos are not supported by most browsers for local OCR. Please export or convert to JPG, PNG, or PDF first.'
        );
      }
      const ocrText = await runOcrOnSources(
        [{ image: file, label: file.name }],
        onProgress
      );
      if (!ocrText) {
        throw new Error(
          'No readable text could be detected in this image. Try a clearer, higher-contrast photo or scan.'
        );
      }
      return {
        text: ocrText,
        fileName: file.name,
        suggestedTitle,
        method: 'Local image OCR',
        warning:
          'Text was extracted from an image via local OCR. Please quickly review numbers, dates, and punctuation before saving.',
      };
    }

    default: {
      const ext = getExtension(file.name);
      if (ext === 'svg' || (file.type || '').toLowerCase() === 'image/svg+xml') {
        throw new Error(
          'SVG files are not supported for contract import. Please upload a PDF, Word (.docx / .doc), text (.txt / .md / .rtf), or raster image (JPG, PNG, WebP, TIFF).'
        );
      }
      throw new Error(
        `Unsupported file format ("${file.name}"). Upload a PDF, Word (.docx / .doc), text (.txt / .md / .rtf / .csv), or image (.jpeg / .jpg / .png / .webp / .tiff) file.`
      );
    }
  }
}
