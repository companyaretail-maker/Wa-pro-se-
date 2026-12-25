import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Indent,
  Outdent,
  Undo2,
  Redo2,
  Search,
  Replace,
  Download,
  Printer,
  Copy,
  Check,
  FileText,
  FileSpreadsheet,
  PenTool,
  ShieldAlert,
  Stamp,
  Layers,
  Upload,
  Trash2,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Hash,
  Sparkles,
  Plus,
  Scissors,
  Eraser,
  BookOpen,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { JURISDICTIONS, JurisdictionRecord } from '../data/jurisdictionsData';
import { WA_COUNTIES } from '../data/courtData';
import {
  BLANK_LINE,
  buildBlankCaptionTemplate,
  exportToDocxBlob,
  buildRichTextPdfBytes,
  applyAdobeProToolsToPdf,
  mergePdfByteArrays,
  organizePdfPages,
  scanAndRedactGr22Pii,
  RedactionBox,
} from '../utils/documentStudioUtils';

interface DocumentProStudioProps {
  title: string;
  onChangeTitle: (title: string) => void;
  content: string;
  onChangeContent: (content: string) => void;
  activeJurisdiction?: JurisdictionRecord | null;
  onSelectJurisdiction?: (jur: JurisdictionRecord) => void;
  onOpenInWorkAi?: () => void;
  onNotify: (msg: string) => void;
}

interface UploadedPdfFile {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  sizeKb: number;
}

type StudioMode = 'word' | 'adobe-pdf';
type AdobePanel = 'bates' | 'stamp' | 'redact' | 'sign' | 'merge' | 'organize';

export const DocumentProStudio: React.FC<DocumentProStudioProps> = ({
  title,
  onChangeTitle,
  content,
  onChangeContent,
  activeJurisdiction,
  onSelectJurisdiction,
  onOpenInWorkAi,
  onNotify,
}) => {
  const [studioMode, setStudioMode] = useState<StudioMode>('word');
  const [adobePanel, setAdobePanel] = useState<AdobePanel>('bates');

  // Dynamic Jurisdiction & County Selector (leaves blank by default unless chosen)
  const [selectedCounty, setSelectedCounty] = useState<string>('');
  const [selectedCourtLevel, setSelectedCourtLevel] = useState<string>('Superior Court');

  // Word Formatting State
  const [fontFamily, setFontFamily] = useState<string>('Times New Roman');
  const [fontSizePt, setFontSizePt] = useState<number>(12);
  const [lineSpacing, setLineSpacing] = useState<number>(1.5);
  const [alignment, setAlignment] = useState<'left' | 'center' | 'right' | 'justify'>('left');
  const [showPleadingLines, setShowPleadingLines] = useState<boolean>(true);
  const [pageZoom, setPageZoom] = useState<number>(100);
  const [textColor, setTextColor] = useState<string>('#111111');
  const [highlightColor, setHighlightColor] = useState<string>('#fef08a');
  const [copied, setCopied] = useState<boolean>(false);
  const [isExportingDocx, setIsExportingDocx] = useState<boolean>(false);

  // Find & Replace State
  const [showFindBar, setShowFindBar] = useState<boolean>(false);
  const [findTerm, setFindTerm] = useState<string>('');
  const [replaceTerm, setReplaceTerm] = useState<string>('');

  // Rich contentEditable ref
  const editorRef = useRef<HTMLDivElement | null>(null);
  const isInternalEditRef = useRef(false);

  // Sync external `content` changes into the WYSIWYG canvas without breaking cursor during typing
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (isInternalEditRef.current) {
      isInternalEditRef.current = false;
      return;
    }
    if (el.innerText !== content) {
      el.innerText = content;
    }
  }, [content, studioMode]);

  const handleEditorInput = () => {
    const el = editorRef.current;
    if (!el) return;
    isInternalEditRef.current = true;
    onChangeContent(el.innerText);
  };

  const execWordCommand = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    try {
      document.execCommand(cmd, false, value);
      handleEditorInput();
    } catch {
      // ignore unsupported command
    }
  };

  const insertSnippetAtCursor = (snippet: string) => {
    const next = content ? `${content}\n\n${snippet}` : snippet;
    onChangeContent(next);
    if (editorRef.current) {
      editorRef.current.innerText = next;
    }
    onNotify('Inserted legal block into document.');
  };

  // Document Metrics (Tabular Numerals)
  const metrics = useMemo(() => {
    const trimmed = content.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = content.length;
    const lines = content ? content.split('\n').length : 0;
    const estPages = Math.max(1, Math.ceil(lines / (lineSpacing >= 2 ? 26 : 36)));
    return { words, chars, lines, estPages };
  }, [content, lineSpacing]);

  // Find & Replace Handlers
  const handleReplaceAll = () => {
    if (!findTerm) return;
    const parts = content.split(findTerm);
    if (parts.length <= 1) {
      onNotify(`No occurrences of "${findTerm}" found.`);
      return;
    }
    const next = parts.join(replaceTerm);
    onChangeContent(next);
    if (editorRef.current) editorRef.current.innerText = next;
    onNotify(`Replaced ${parts.length - 1} occurrence(s).`);
  };

  const handleImportTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onChangeTitle(file.name.replace(/\.[^.]+$/, ''));
    onChangeContent(text);
    if (editorRef.current) editorRef.current.innerText = text;
    onNotify(`Imported "${file.name}" into Word Studio.`);
    e.target.value = '';
  };

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      const blob = await exportToDocxBlob({
        title: title || 'Legal_Document',
        plainText: content,
        fontFamily,
        fontSizePt,
        lineSpacing,
        alignment,
        showLineNumbers: showPleadingLines,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(title || 'Legal_Document').replace(/[^a-zA-Z0-9_-]/g, '_')}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('Exported native Microsoft Word (.docx) file.');
    } catch (err) {
      console.error('DOCX export failed:', err);
      onNotify('Unable to export .docx right now.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  // =========================================================================
  // ADOBE ACROBAT PRO PDF STUDIO STATE & ENGINE
  // =========================================================================
  const [pdfSourceBytes, setPdfSourceBytes] = useState<Uint8Array | null>(null);
  const [pdfSourceName, setPdfSourceName] = useState<string>('Current Word Document (Live)');
  const [pdfPageCount, setPdfPageCount] = useState<number>(1);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfFinalBytes, setPdfFinalBytes] = useState<Uint8Array | null>(null);
  const [isProcessingPdf, setIsProcessingPdf] = useState<boolean>(false);

  // Bates Numbering
  const [batesEnabled, setBatesEnabled] = useState<boolean>(true);
  const [batesPrefix, setBatesPrefix] = useState<string>('EXH-');
  const [batesStartNumber, setBatesStartNumber] = useState<number>(1);
  const [batesPadding, setBatesPadding] = useState<number>(4);
  const [batesPosition, setBatesPosition] = useState<'bottom-right' | 'bottom-center' | 'top-right'>('bottom-right');
  const [includePageNumbers, setIncludePageNumbers] = useState<boolean>(true);

  // Court Stamps & Watermarks
  const [stampEnabled, setStampEnabled] = useState<boolean>(false);
  const [stampText, setStampText] = useState<string>('EXHIBIT A');
  const [stampColor, setStampColor] = useState<'red' | 'blue' | 'black' | 'gold'>('red');
  const [stampStyle, setStampStyle] = useState<'box-top-right' | 'diagonal-watermark'>('box-top-right');

  // GR 22 Black-Box Redactions
  const [redactionBoxes, setRedactionBoxes] = useState<RedactionBox[]>([]);
  const [newRedactPage, setNewRedactPage] = useState<number>(1);
  const [newRedactX, setNewRedactX] = useState<number>(72);
  const [newRedactY, setNewRedactY] = useState<number>(620);
  const [newRedactW, setNewRedactW] = useState<number>(220);
  const [newRedactH, setNewRedactH] = useState<number>(20);
  const [newRedactLabel, setNewRedactLabel] = useState<string>('REDACTED (GR 22)');

  // Digital Signature Canvas
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawingSig, setIsDrawingSig] = useState<boolean>(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [signaturePage, setSignaturePage] = useState<number>(0); // 0 = last page
  const [signaturePosition, setSignaturePosition] = useState<'bottom-left' | 'bottom-right' | 'center-bottom'>('bottom-left');
  const [signatureLabel, setSignatureLabel] = useState<string>('');
  const [typedSignature, setTypedSignature] = useState<string>('');

  // PDF Merge Queue & Page Organizer
  const [mergeQueue, setMergeQueue] = useState<UploadedPdfFile[]>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([1]);
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});

  // Build / Refresh Live PDF Preview whenever entering Adobe Pro mode or clicking Apply
  const rebuildAdobePdf = async (overrideSource?: Uint8Array) => {
    setIsProcessingPdf(true);
    try {
      const baseBytes =
        overrideSource ||
        pdfSourceBytes ||
        (await buildRichTextPdfBytes({
          title: title || 'Legal Document',
          plainText: content || ' ',
          fontSizePt,
          lineSpacing,
          pleadingPaperLines: showPleadingLines,
        }));

      const docInfo = await PDFDocument.load(baseBytes);
      const count = docInfo.getPageCount();
      setPdfPageCount(count);
      setSelectedPages((prev) =>
        prev.length === 0 || prev.some((p) => p > count)
          ? Array.from({ length: count }, (_, i) => i + 1)
          : prev
      );

      const transformed = await applyAdobeProToolsToPdf(baseBytes, {
        batesEnabled,
        batesPrefix,
        batesStartNumber,
        batesPadding,
        batesPosition,
        includePageNumbers,
        stampEnabled,
        stampText,
        stampColor,
        stampStyle,
        redactionBoxes,
        signatureDataUrl,
        signaturePage,
        signaturePosition,
        signatureLabel,
      });

      setPdfFinalBytes(transformed);
      setPdfPreviewUrl((oldUrl) => {
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        return URL.createObjectURL(new Blob([transformed], { type: 'application/pdf' }));
      });
    } catch (err) {
      console.error('Adobe Pro PDF processing error:', err);
      onNotify('Error processing PDF. Check file format and try again.');
    } finally {
      setIsProcessingPdf(false);
    }
  };

  // Auto-generate PDF when switching to Adobe Pro mode
  useEffect(() => {
    if (studioMode === 'adobe-pdf') {
      void rebuildAdobePdf();
    }
  }, [studioMode]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
    };
  }, [pdfPreviewUrl]);

  // Upload existing PDF for Adobe Pro Editing
  const handleUploadSinglePdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const arr = new Uint8Array(await file.arrayBuffer());
      const loaded = await PDFDocument.load(arr);
      setPdfSourceBytes(arr);
      setPdfSourceName(file.name);
      setPdfPageCount(loaded.getPageCount());
      setSelectedPages(Array.from({ length: loaded.getPageCount() }, (_, i) => i + 1));
      setPageRotations({});
      await rebuildAdobePdf(arr);
      onNotify(`Loaded "${file.name}" (${loaded.getPageCount()} pages) in Adobe Pro PDF Studio.`);
    } catch {
      onNotify('Could not read PDF file. Make sure it is a valid, unencrypted PDF.');
    }
    e.target.value = '';
  };

  // Upload PDFs into Merge Queue
  const handleAddPdfsToMerge = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    const added: UploadedPdfFile[] = [];
    for (const file of files) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const doc = await PDFDocument.load(bytes);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          bytes,
          pageCount: doc.getPageCount(),
          sizeKb: Math.max(1, Math.round(bytes.byteLength / 1024)),
        });
      } catch {
        onNotify(`Skipped "${file.name}" (invalid PDF).`);
      }
    }
    if (added.length > 0) {
      setMergeQueue((prev) => [...prev, ...added]);
      onNotify(`Added ${added.length} PDF(s) to merge packet.`);
    }
    e.target.value = '';
  };

  const handleMergePacket = async () => {
    if (mergeQueue.length === 0) return;
    setIsProcessingPdf(true);
    try {
      const allBytes: Uint8Array[] = [];
      // Option: include current Word doc first if desired — merge queue combines all queued PDFs
      mergeQueue.forEach((f) => allBytes.push(f.bytes));
      const mergedBytes = await mergePdfByteArrays(allBytes);
      setPdfSourceBytes(mergedBytes);
      setPdfSourceName(`Merged_Packet_${mergeQueue.length}_Files.pdf`);
      await rebuildAdobePdf(mergedBytes);
      onNotify(`Merged ${mergeQueue.length} PDF files into a single court filing packet.`);
    } catch {
      onNotify('Failed to merge PDF files.');
    } finally {
      setIsProcessingPdf(false);
    }
  };

  const handleApplyPageOrganization = async () => {
    if (selectedPages.length === 0) {
      onNotify('Select at least one page to keep.');
      return;
    }
    setIsProcessingPdf(true);
    try {
      const base =
        pdfSourceBytes ||
        (await buildRichTextPdfBytes({
          title: title || 'Legal Document',
          plainText: content || ' ',
          fontSizePt,
          lineSpacing,
          pleadingPaperLines: showPleadingLines,
        }));
      const organized = await organizePdfPages(base, selectedPages, pageRotations);
      setPdfSourceBytes(organized);
      setPageRotations({});
      await rebuildAdobePdf(organized);
      onNotify(`Updated PDF to ${selectedPages.length} organized page(s).`);
    } catch {
      onNotify('Failed to organize PDF pages.');
    } finally {
      setIsProcessingPdf(false);
    }
  };

  // Signature Pad Drawing Helpers
  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startSigDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setIsDrawingSig(true);
    const pt = getCanvasPoint(e);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const moveSigDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingSig) return;
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const endSigDraw = () => {
    if (!isDrawingSig) return;
    setIsDrawingSig(false);
    const canvas = sigCanvasRef.current;
    if (canvas) {
      setSignatureDataUrl(canvas.toDataURL('image/png'));
    }
  };

  const clearSigCanvas = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setSignatureDataUrl(null);
  };

  const renderTypedSignatureToCanvas = () => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !typedSignature.trim()) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'italic 34px Georgia, serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(typedSignature.trim(), 16, 62);
    setSignatureDataUrl(canvas.toDataURL('image/png'));
    onNotify('Generated cursive e-signature ready to stamp onto PDF.');
  };

  const handleDownloadFinalPdf = async () => {
    let bytes = pdfFinalBytes;
    if (!bytes) {
      bytes = await buildRichTextPdfBytes({
        title: title || 'Legal Document',
        plainText: content || ' ',
        fontSizePt,
        lineSpacing,
        pleadingPaperLines: showPleadingLines,
      });
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'Legal_Document').replace(/[^a-zA-Z0-9_-]/g, '_')}_PRO.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Downloaded Adobe Pro processed PDF.');
  };

  return (
    <div className="bg-[#161618] border border-[var(--border)] rounded-[4px] overflow-hidden flex flex-col">
      {/* =====================================================================
          TOP STUDIO HEADER: DOCUMENT TITLE + MODE SWITCHER (WORD / ADOBE PRO)
          ===================================================================== */}
      <div className="px-4 py-3 border-b border-[var(--border)] bg-[#111113] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          <FileText className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder="Untitled Court Pleading or Legal Document"
            className="bg-transparent text-sm sm:text-base font-bold text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none flex-1 min-w-0 border-b border-transparent focus:border-[var(--accent)] pb-0.5"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {/* Segmented Mode Switch: Word Studio vs Adobe Pro PDF Tools */}
          <div className="flex items-center bg-[#0D0D0E] border border-[var(--border)] rounded-[4px] p-0.5">
            <button
              type="button"
              onClick={() => setStudioMode('word')}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-mono-code transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                studioMode === 'word'
                  ? 'bg-[#2563eb] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Microsoft Word Tools</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('adobe-pdf')}
              className={`px-3 py-1.5 rounded-[3px] text-xs font-mono-code transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                studioMode === 'adobe-pdf'
                  ? 'bg-[#dc2626] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Stamp className="w-3.5 h-3.5" />
              <span>Adobe Pro PDF Tools</span>
            </button>
          </div>

          <button
            type="button"
            disabled={isExportingDocx}
            onClick={handleExportDocx}
            className="px-3 py-1.5 rounded-[4px] bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            title="Export native Microsoft Word .docx file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingDocx ? 'Saving...' : 'Export .docx'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadFinalPdf}
            className="px-3 py-1.5 rounded-[4px] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0D0D0E] text-xs font-mono-code font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Export court-ready PDF"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* =====================================================================
          MODE 1: MICROSOFT WORD TOOLS RIBBON & PAPER CANVAS
          ===================================================================== */}
      {studioMode === 'word' && (
        <div className="flex flex-col">
          {/* Ribbon Row 1: Font, Paragraph, Color, Alignment, Lists, Line Spacing */}
          <div className="px-3 py-2 border-b border-[var(--border)] bg-[#141416] flex flex-wrap items-center gap-1.5 text-xs">
            {/* Undo / Redo */}
            <div className="flex items-center gap-0.5 pr-2 border-r border-[var(--border)]">
              <button
                type="button"
                onClick={() => execWordCommand('undo')}
                className="p-1.5 rounded-[3px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.06] cursor-pointer"
                title="Undo"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => execWordCommand('redo')}
                className="p-1.5 rounded-[3px] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/[0.06] cursor-pointer"
                title="Redo"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Font Family & Font Size */}
            <div className="flex items-center gap-1 pr-2 border-r border-[var(--border)]">
              <select
                aria-label="Font family"
                value={fontFamily}
                onChange={(e) => {
                  setFontFamily(e.target.value);
                  execWordCommand('fontName', e.target.value);
                }}
                className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 text-xs text-[var(--ink)] cursor-pointer"
              >
                <option value="Times New Roman">Times New Roman (GR 14)</option>
                <option value="Georgia">Georgia</option>
                <option value="Calibri">Calibri</option>
                <option value="Arial">Arial</option>
                <option value="Courier New">Courier New</option>
              </select>

              <select
                aria-label="Font size"
                value={fontSizePt}
                onChange={(e) => setFontSizePt(Number(e.target.value))}
                className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-1.5 py-1 text-xs font-mono-code text-[var(--ink)] cursor-pointer"
              >
                {[10, 11, 12, 13, 14, 16, 18, 22].map((sz) => (
                  <option key={sz} value={sz}>
                    {sz} pt
                  </option>
                ))}
              </select>
            </div>

            {/* Text Style Controls */}
            <div className="flex items-center gap-0.5 pr-2 border-r border-[var(--border)]">
              <button type="button" onClick={() => execWordCommand('bold')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Bold (Ctrl+B)">
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('italic')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Italic (Ctrl+I)">
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('underline')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Underline (Ctrl+U)">
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('strikeThrough')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Strikethrough">
                <Strikethrough className="w-3.5 h-3.5" />
              </button>
              <label className="p-1 rounded-[3px] hover:bg-white/[0.08] cursor-pointer flex items-center" title="Text color">
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => {
                    setTextColor(e.target.value);
                    execWordCommand('foreColor', e.target.value);
                  }}
                  className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="p-1 rounded-[3px] hover:bg-white/[0.08] cursor-pointer flex items-center" title="Highlight color">
                <input
                  type="color"
                  value={highlightColor}
                  onChange={(e) => {
                    setHighlightColor(e.target.value);
                    execWordCommand('hiliteColor', e.target.value);
                  }}
                  className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>

            {/* Alignment */}
            <div className="flex items-center gap-0.5 pr-2 border-r border-[var(--border)]">
              {(
                [
                  { id: 'left', cmd: 'justifyLeft', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                  { id: 'center', cmd: 'justifyCenter', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                  { id: 'right', cmd: 'justifyRight', icon: <AlignRight className="w-3.5 h-3.5" /> },
                  { id: 'justify', cmd: 'justifyFull', icon: <AlignJustify className="w-3.5 h-3.5" /> },
                ] as const
              ).map((al) => (
                <button
                  key={al.id}
                  type="button"
                  onClick={() => {
                    setAlignment(al.id);
                    execWordCommand(al.cmd);
                  }}
                  className={`p-1.5 rounded-[3px] cursor-pointer ${
                    alignment === al.id ? 'bg-[var(--accent)] text-[#0D0D0E]' : 'text-[var(--ink)] hover:bg-white/[0.08]'
                  }`}
                  title={`Align ${al.id}`}
                >
                  {al.icon}
                </button>
              ))}
            </div>

            {/* Lists & Indentation */}
            <div className="flex items-center gap-0.5 pr-2 border-r border-[var(--border)]">
              <button type="button" onClick={() => execWordCommand('insertUnorderedList')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Bullet list">
                <List className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('insertOrderedList')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Numbered list">
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('outdent')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Decrease indent">
                <Outdent className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => execWordCommand('indent')} className="p-1.5 rounded-[3px] text-[var(--ink)] hover:bg-white/[0.08] cursor-pointer" title="Increase indent">
                <Indent className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Line Spacing & Pleading Paper Line Numbers */}
            <div className="flex items-center gap-1.5 pr-2 border-r border-[var(--border)]">
              <select
                aria-label="Line spacing"
                value={lineSpacing}
                onChange={(e) => setLineSpacing(Number(e.target.value))}
                className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 text-xs font-mono-code text-[var(--ink)] cursor-pointer"
              >
                <option value={1.0}>1.0 Single</option>
                <option value={1.15}>1.15 Standard</option>
                <option value={1.5}>1.5 Legal</option>
                <option value={2.0}>2.0 Double (GR 14)</option>
              </select>

              <button
                type="button"
                onClick={() => setShowPleadingLines((prev) => !prev)}
                className={`px-2 py-1 rounded-[3px] border text-[11px] font-mono-code cursor-pointer whitespace-nowrap ${
                  showPleadingLines
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
                title="Toggle 1–28 court pleading paper margin lines"
              >
                Lines 1–28
              </button>
            </div>

            {/* Find/Replace, Import, Copy, Print */}
            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                onClick={() => setShowFindBar((prev) => !prev)}
                className={`px-2 py-1 rounded-[3px] border text-[11px] font-mono-code flex items-center gap-1 cursor-pointer ${
                  showFindBar ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Search className="w-3 h-3" />
                <span>Find &amp; Replace</span>
              </button>

              <label className="px-2 py-1 rounded-[3px] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] flex items-center gap-1 cursor-pointer">
                <Upload className="w-3 h-3" />
                <span>Import</span>
                <input type="file" accept=".txt,.md,.html" onChange={handleImportTextFile} className="hidden" />
              </label>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(content);
                  setCopied(true);
                  onNotify('Copied document text to clipboard.');
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="p-1.5 rounded-[3px] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                title="Copy all text"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="p-1.5 rounded-[3px] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                title="Print document"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Ribbon Row 2: Dynamic Jurisdiction / County Blank-Caption Inserter + Legal Blocks */}
          <div className="px-3 py-2 border-b border-[var(--border)] bg-[#111113] flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-mono-code text-[var(--ink-muted)]">Legal Insert:</span>

            <select
              aria-label="Jurisdiction for caption"
              value={activeJurisdiction?.id || ''}
              onChange={(e) => {
                const found = JURISDICTIONS.find((j) => j.id === e.target.value);
                if (found && onSelectJurisdiction) onSelectJurisdiction(found);
              }}
              className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 text-[11px] font-mono-code text-[var(--ink)] cursor-pointer max-w-[170px]"
            >
              <option value="">-- Jurisdiction --</option>
              {JURISDICTIONS.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.shortName}
                </option>
              ))}
            </select>

            <select
              aria-label="County for caption"
              value={selectedCounty}
              onChange={(e) => setSelectedCounty(e.target.value)}
              className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 text-[11px] font-mono-code text-[var(--ink)] cursor-pointer max-w-[190px]"
            >
              <option value="">County of ____________ (Blank)</option>
              {WA_COUNTIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Court level for caption"
              value={selectedCourtLevel}
              onChange={(e) => setSelectedCourtLevel(e.target.value)}
              className="bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 text-[11px] font-mono-code text-[var(--ink)] cursor-pointer"
            >
              <option value="Superior Court">Superior Court</option>
              <option value="District Court">District Court</option>
              <option value="Municipal Court">Municipal Court</option>
            </select>

            <button
              type="button"
              onClick={() =>
                insertSnippetAtCursor(
                  buildBlankCaptionTemplate({
                    jurisdiction: activeJurisdiction,
                    county: selectedCounty,
                    courtLevel: selectedCourtLevel,
                    documentTitle: title,
                  })
                )
              }
              className="px-2.5 py-1 rounded-[3px] border border-[var(--accent)]/60 text-[var(--accent)] hover:bg-[var(--accent-soft)] text-[11px] font-mono-code font-semibold cursor-pointer whitespace-nowrap"
            >
              + Insert Blank Caption
            </button>

            <button
              type="button"
              onClick={() =>
                insertSnippetAtCursor(
                  `I declare under penalty of perjury under the laws of the State of Washington that the foregoing is true and correct.\n\nSigned at ${BLANK_LINE}, ________________ on __________________, 20___.\n\n________________________________________\n${BLANK_LINE}, Pro Se`
                )
              }
              className="px-2.5 py-1 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink)] text-[11px] font-mono-code cursor-pointer whitespace-nowrap"
            >
              + Perjury &amp; Signature Block
            </button>

            <button
              type="button"
              onClick={() =>
                insertSnippetAtCursor(
                  `CERTIFICATE OF SERVICE (CR 5)\nI declare under penalty of perjury that on __________________, 20___, I served a true and correct copy of the foregoing document upon ${BLANK_LINE} at ${BLANK_LINE} via [ ] E-Service  [ ] USPS First-Class/Certified Mail  [ ] Hand Delivery.\n\n________________________________________\n${BLANK_LINE}`
                )
              }
              className="px-2.5 py-1 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink)] text-[11px] font-mono-code cursor-pointer whitespace-nowrap"
            >
              + Certificate of Service
            </button>

            <button
              type="button"
              onClick={() => {
                const { redactedText, matchesFound } = scanAndRedactGr22Pii(content);
                if (matchesFound === 0) {
                  onNotify('GR 22 Scan: No SSNs, DOBs, or bank account numbers detected.');
                } else {
                  onChangeContent(redactedText);
                  if (editorRef.current) editorRef.current.innerText = redactedText;
                  onNotify(`GR 22 Redacted ${matchesFound} sensitive item(s) automatically.`);
                }
              }}
              className="px-2.5 py-1 rounded-[3px] border border-red-500/40 text-red-300 hover:bg-red-500/10 text-[11px] font-mono-code cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <ShieldAlert className="w-3 h-3" />
              <span>GR 22 Auto-Redact</span>
            </button>

            {onOpenInWorkAi && (
              <button
                type="button"
                onClick={onOpenInWorkAi}
                className="px-2.5 py-1 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--accent)] text-[11px] font-mono-code cursor-pointer whitespace-nowrap flex items-center gap-1 ml-auto"
              >
                <Sparkles className="w-3 h-3" />
                <span>Refine in Work AI</span>
              </button>
            )}
          </div>

          {/* Optional Find & Replace Bar */}
          {showFindBar && (
            <div className="px-4 py-2 border-b border-[var(--border)] bg-[#0D0D0E] flex flex-wrap items-center gap-2 text-xs">
              <Search className="w-3.5 h-3.5 text-[var(--accent)]" />
              <input
                type="text"
                value={findTerm}
                onChange={(e) => setFindTerm(e.target.value)}
                placeholder="Find text..."
                className="bg-[#161618] border border-[var(--border)] rounded-[3px] px-2.5 py-1 text-xs text-[var(--ink)] w-44 focus:outline-none focus:border-[var(--accent)]"
              />
              <Replace className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
              <input
                type="text"
                value={replaceTerm}
                onChange={(e) => setReplaceTerm(e.target.value)}
                placeholder="Replace with..."
                className="bg-[#161618] border border-[var(--border)] rounded-[3px] px-2.5 py-1 text-xs text-[var(--ink)] w-44 focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleReplaceAll}
                className="px-3 py-1 rounded-[3px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer"
              >
                Replace All
              </button>
            </div>
          )}

          {/* Authentic 8.5 x 11 Legal Paper Canvas */}
          <div className="bg-[#1c1c1f] p-4 sm:p-6 overflow-auto max-h-[680px] flex justify-center">
            <div
              className="bg-white text-[#111111] shadow-2xl border border-neutral-300 relative transition-transform origin-top"
              style={{
                width: '816px',
                minHeight: '1056px',
                transform: `scale(${pageZoom / 100})`,
              }}
            >
              {/* Optional Washington GR 14 1–28 Pleading Paper Line Numbers & Double Vertical Rule */}
              {showPleadingLines && (
                <div
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-0 w-16 border-r-2 border-double border-neutral-400 select-none flex flex-col justify-between py-14 px-2 text-right font-mono text-[10px] text-neutral-400"
                >
                  {Array.from({ length: 28 }, (_, i) => (
                    <span key={i + 1} className="leading-none">
                      {i + 1}
                    </span>
                  ))}
                </div>
              )}

              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={handleEditorInput}
                spellCheck
                className="w-full min-h-[1056px] outline-none whitespace-pre-wrap break-words"
                style={{
                  paddingTop: '56px',
                  paddingBottom: '56px',
                  paddingRight: '64px',
                  paddingLeft: showPleadingLines ? '84px' : '64px',
                  fontFamily,
                  fontSize: `${fontSizePt}pt`,
                  lineHeight: String(lineSpacing),
                  textAlign: alignment,
                }}
              />
            </div>
          </div>

          {/* Word Status Footer */}
          <div className="px-4 py-2 border-t border-[var(--border)] bg-[#111113] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code text-[var(--ink-muted)] tabular-nums">
            <div className="flex items-center gap-3">
              <span>{metrics.words} words</span>
              <span>·</span>
              <span>{metrics.chars} chars</span>
              <span>·</span>
              <span>Est. {metrics.estPages} page(s)</span>
              <span>·</span>
              <span>{fontFamily} {fontSizePt}pt · {lineSpacing}x</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Zoom:</span>
              {[85, 100, 115].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setPageZoom(z)}
                  className={`px-1.5 py-0.5 rounded-[3px] cursor-pointer ${
                    pageZoom === z ? 'bg-[var(--accent)] text-[#0D0D0E] font-bold' : 'hover:bg-white/10'
                  }`}
                >
                  {z}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 2: ADOBE ACROBAT PRO PDF TOOLS + LIVE PDF PREVIEW
          ===================================================================== */}
      {studioMode === 'adobe-pdf' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 min-h-[640px]">
          {/* Left Adobe Pro Tool Sidebar (5 cols) */}
          <div className="xl:col-span-5 border-b xl:border-b-0 xl:border-r border-[var(--border)] bg-[#111113] flex flex-col">
            {/* Source PDF Controls */}
            <div className="p-3.5 border-b border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-code text-[var(--ink-muted)] truncate">
                  Active PDF: <strong className="text-[var(--ink)]">{pdfSourceName}</strong> ({pdfPageCount}p)
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="px-2.5 py-1 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-mono-code text-[var(--ink)] flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3 h-3 text-[var(--accent)]" />
                    <span>Open PDF</span>
                    <input type="file" accept="application/pdf" onChange={handleUploadSinglePdf} className="hidden" />
                  </label>
                  {pdfSourceBytes && (
                    <button
                      type="button"
                      onClick={() => {
                        setPdfSourceBytes(null);
                        setPdfSourceName('Current Word Document (Live)');
                        void rebuildAdobePdf(undefined);
                      }}
                      className="px-2 py-1 rounded-[3px] border border-[var(--border)] text-[11px] font-mono-code text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      Use Word Draft
                    </button>
                  )}
                </div>
              </div>

              {/* 6 Adobe Pro Tool Tabs */}
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'bates', label: 'Bates & Pages', icon: <Hash className="w-3 h-3" /> },
                    { id: 'stamp', label: 'Court Stamps', icon: <Stamp className="w-3 h-3" /> },
                    { id: 'redact', label: 'GR 22 Redact', icon: <ShieldAlert className="w-3 h-3" /> },
                    { id: 'sign', label: 'E-Signature', icon: <PenTool className="w-3 h-3" /> },
                    { id: 'merge', label: 'Merge PDFs', icon: <Layers className="w-3 h-3" /> },
                    { id: 'organize', label: 'Split / Rotate', icon: <Scissors className="w-3 h-3" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdobePanel(t.id)}
                    className={`px-2 py-1.5 rounded-[3px] text-[11px] font-mono-code flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      adobePanel === t.id
                        ? 'bg-[#dc2626] text-white font-bold'
                        : 'bg-[#161618] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {t.icon}
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Active Adobe Pro Tool Controls */}
            <div className="p-4 space-y-4 flex-1 overflow-y-auto text-xs">
              {/* 1. BATES NUMBERING */}
              {adobePanel === 'bates' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">Bates Numbering &amp; Page Indexing</div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Stamp sequential Bates numbers and court page footers permanently onto every page of the PDF.
                  </p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={batesEnabled} onChange={(e) => setBatesEnabled(e.target.checked)} />
                    <span>Enable Bates Numbering</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Prefix</label>
                      <input value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Start #</label>
                      <input type="number" min={1} value={batesStartNumber} onChange={(e) => setBatesStartNumber(Math.max(1, Number(e.target.value)))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code tabular-nums" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Digits</label>
                      <input type="number" min={2} max={8} value={batesPadding} onChange={(e) => setBatesPadding(Math.max(2, Number(e.target.value)))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code tabular-nums" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Position</label>
                    <select value={batesPosition} onChange={(e) => setBatesPosition(e.target.value as any)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code cursor-pointer">
                      <option value="bottom-right">Bottom Right (Standard Exhibit)</option>
                      <option value="bottom-center">Bottom Center</option>
                      <option value="top-right">Top Right</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                    <input type="checkbox" checked={includePageNumbers} onChange={(e) => setIncludePageNumbers(e.target.checked)} />
                    <span>Add &ldquo;Page X of Y&rdquo; Footer</span>
                  </label>
                </div>
              )}

              {/* 2. COURT STAMPS & WATERMARKS */}
              {adobePanel === 'stamp' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">Official Legal Stamps &amp; Watermarks</div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={stampEnabled} onChange={(e) => setStampEnabled(e.target.checked)} />
                    <span>Apply Stamp to Every Page</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['EXHIBIT A', 'FILED', 'CONFIDENTIAL — GR 22', 'COPY', 'ORIGINAL', 'DRAFT'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          setStampText(preset);
                          setStampEnabled(true);
                        }}
                        className="px-2 py-1 rounded-[3px] bg-[#161618] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-mono-code cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Custom Stamp Text</label>
                    <input value={stampText} onChange={(e) => setStampText(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2.5 py-1.5 font-mono-code" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Ink Color</label>
                      <select value={stampColor} onChange={(e) => setStampColor(e.target.value as any)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code cursor-pointer">
                        <option value="red">Court Red</option>
                        <option value="blue">Clerk Blue</option>
                        <option value="black">Black Ink</option>
                        <option value="gold">Archive Gold</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Placement</label>
                      <select value={stampStyle} onChange={(e) => setStampStyle(e.target.value as any)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code cursor-pointer">
                        <option value="box-top-right">Top-Right Framed Box</option>
                        <option value="diagonal-watermark">Diagonal Watermark</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* 3. GR 22 BLACK-BOX REDACTION */}
              {adobePanel === 'redact' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">Permanent PDF Black-Box Redaction (GR 22)</div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Burns solid black redaction boxes permanently into the exported PDF coordinates (612×792 pt letter page).
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Page #</label>
                      <input type="number" min={1} max={pdfPageCount} value={newRedactPage} onChange={(e) => setNewRedactPage(Math.max(1, Number(e.target.value)))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">X (Left pt)</label>
                      <input type="number" min={0} max={580} value={newRedactX} onChange={(e) => setNewRedactX(Number(e.target.value))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Y (Bottom pt)</label>
                      <input type="number" min={0} max={760} value={newRedactY} onChange={(e) => setNewRedactY(Number(e.target.value))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Width (pt)</label>
                      <input type="number" min={20} max={540} value={newRedactW} onChange={(e) => setNewRedactW(Number(e.target.value))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Height (pt)</label>
                      <input type="number" min={10} max={200} value={newRedactH} onChange={(e) => setNewRedactH(Number(e.target.value))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Overlay Text</label>
                      <input value={newRedactLabel} onChange={(e) => setNewRedactLabel(e.target.value)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1 font-mono-code" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRedactionBoxes((prev) => [
                        ...prev,
                        {
                          id: String(Date.now()),
                          pageNumber: newRedactPage,
                          x: newRedactX,
                          y: newRedactY,
                          width: newRedactW,
                          height: newRedactH,
                          label: newRedactLabel,
                        },
                      ]);
                    }}
                    className="w-full py-1.5 rounded-[3px] bg-[#161618] border border-[var(--accent)] text-[var(--accent)] font-mono-code font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Black Redaction Box</span>
                  </button>

                  {redactionBoxes.length > 0 && (
                    <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[3px] bg-[#0D0D0E]">
                      {redactionBoxes.map((b) => (
                        <div key={b.id} className="px-2.5 py-1.5 flex items-center justify-between text-[11px] font-mono-code">
                          <span>
                            Pg {b.pageNumber} · ({b.x},{b.y}) {b.width}×{b.height}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRedactionBoxes((prev) => prev.filter((item) => item.id !== b.id))}
                            className="text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4. E-SIGNATURE PAD */}
              {adobePanel === 'sign' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">Digital E-Signature Pad &amp; PDF Stamp</div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Draw your signature below or type it in cursive, then click Apply Changes to embed it onto the PDF.
                  </p>
                  <div className="bg-white rounded-[3px] border border-neutral-400 overflow-hidden">
                    <canvas
                      ref={sigCanvasRef}
                      width={340}
                      height={100}
                      onMouseDown={startSigDraw}
                      onMouseMove={moveSigDraw}
                      onMouseUp={endSigDraw}
                      onMouseLeave={endSigDraw}
                      onTouchStart={startSigDraw}
                      onTouchMove={moveSigDraw}
                      onTouchEnd={endSigDraw}
                      className="w-full h-[100px] cursor-crosshair touch-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={typedSignature}
                      onChange={(e) => setTypedSignature(e.target.value)}
                      placeholder="Or type signature name..."
                      className="flex-1 bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2.5 py-1.5 text-xs text-[var(--ink)]"
                    />
                    <button type="button" onClick={renderTypedSignatureToCanvas} className="px-2.5 py-1.5 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-mono-code cursor-pointer">
                      Render
                    </button>
                    <button type="button" onClick={clearSigCanvas} className="p-1.5 rounded-[3px] border border-[var(--border)] text-[var(--ink-muted)] hover:text-red-400 cursor-pointer" title="Clear signature">
                      <Eraser className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Target Page (0 = Last)</label>
                      <input type="number" min={0} max={pdfPageCount} value={signaturePage} onChange={(e) => setSignaturePage(Number(e.target.value))} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Placement</label>
                      <select value={signaturePosition} onChange={(e) => setSignaturePosition(e.target.value as any)} className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2 py-1.5 font-mono-code cursor-pointer">
                        <option value="bottom-left">Bottom Left</option>
                        <option value="bottom-right">Bottom Right</option>
                        <option value="center-bottom">Bottom Center</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-mono-code text-[var(--ink-muted)] mb-1">Printed Signer Line Below Signature</label>
                    <input value={signatureLabel} onChange={(e) => setSignatureLabel(e.target.value)} placeholder="Printed Name, Pro Se / Date" className="w-full bg-[#0D0D0E] border border-[var(--border)] rounded-[3px] px-2.5 py-1.5 font-mono-code" />
                  </div>
                </div>
              )}

              {/* 5. MERGE MULTIPLE PDFs */}
              {adobePanel === 'merge' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">PDF Merger &amp; Court Filing Packet Assembler</div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Combine your motion, declarations, exhibits, and proof of service into one court-ready PDF packet.
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="flex-1 py-2 px-3 rounded-[3px] border border-dashed border-[var(--accent)]/60 hover:bg-[var(--accent-soft)] text-center text-xs font-mono-code text-[var(--accent)] cursor-pointer">
                      + Add PDF Files to Packet
                      <input type="file" accept="application/pdf" multiple onChange={handleAddPdfsToMerge} className="hidden" />
                    </label>
                    <button
                      type="button"
                      onClick={async () => {
                        const bytes = await buildRichTextPdfBytes({
                          title: title || 'Current Draft',
                          plainText: content || ' ',
                          fontSizePt,
                          lineSpacing,
                          pleadingPaperLines: showPleadingLines,
                        });
                        const doc = await PDFDocument.load(bytes);
                        setMergeQueue((prev) => [
                          ...prev,
                          {
                            id: String(Date.now()),
                            name: `${title || 'Current_Word_Draft'}.pdf`,
                            bytes,
                            pageCount: doc.getPageCount(),
                            sizeKb: Math.max(1, Math.round(bytes.byteLength / 1024)),
                          },
                        ]);
                        onNotify('Added current Word document to merge queue.');
                      }}
                      className="px-2.5 py-2 rounded-[3px] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-mono-code cursor-pointer whitespace-nowrap"
                    >
                      + Add Word Draft
                    </button>
                  </div>

                  {mergeQueue.length > 0 && (
                    <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[3px] bg-[#0D0D0E]">
                      {mergeQueue.map((item, idx) => (
                        <div key={item.id} className="px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] font-mono-code">
                          <div className="min-w-0">
                            <div className="text-[var(--ink)] truncate">{idx + 1}. {item.name}</div>
                            <div className="text-[10px] text-[var(--ink-muted)]">{item.pageCount}p · {item.sizeKb} KB</div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const next = [...mergeQueue];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                setMergeQueue(next);
                              }}
                              className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === mergeQueue.length - 1}
                              onClick={() => {
                                const next = [...mergeQueue];
                                [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                setMergeQueue(next);
                              }}
                              className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setMergeQueue((prev) => prev.filter((f) => f.id !== item.id))}
                              className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={mergeQueue.length < 1 || isProcessingPdf}
                    onClick={handleMergePacket}
                    className="w-full py-2 rounded-[3px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer disabled:opacity-40"
                  >
                    Merge {mergeQueue.length} File(s) into Single PDF
                  </button>
                </div>
              )}

              {/* 6. SPLIT / EXTRACT / ROTATE PAGES */}
              {adobePanel === 'organize' && (
                <div className="space-y-3">
                  <div className="font-semibold text-[var(--ink)]">Organize, Rotate &amp; Extract PDF Pages</div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Toggle pages to keep or rotate 90° clockwise, then apply to create a clean extracted PDF.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {Array.from({ length: pdfPageCount }, (_, i) => i + 1).map((pageNum) => {
                      const kept = selectedPages.includes(pageNum);
                      const rot = pageRotations[pageNum] || 0;
                      return (
                        <div
                          key={pageNum}
                          className={`p-2 rounded-[3px] border flex items-center justify-between font-mono-code text-[11px] ${
                            kept ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[#0D0D0E] opacity-55'
                          }`}
                        >
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={kept}
                              onChange={() =>
                                setSelectedPages((prev) =>
                                  prev.includes(pageNum)
                                    ? prev.filter((p) => p !== pageNum)
                                    : [...prev, pageNum].sort((a, b) => a - b)
                                )
                              }
                            />
                            <span>Page {pageNum} {rot ? `(${rot}°)` : ''}</span>
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setPageRotations((prev) => ({ ...prev, [pageNum]: ((prev[pageNum] || 0) + 90) % 360 }))
                            }
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
                            title="Rotate 90° clockwise"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyPageOrganization}
                    className="w-full py-2 rounded-[3px] bg-[var(--accent)] text-[#0D0D0E] font-mono-code font-bold cursor-pointer"
                  >
                    Apply Split / Rotate ({selectedPages.length} Pages Kept)
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Apply & Refresh Live Preview Button */}
            <div className="p-3.5 border-t border-[var(--border)] bg-[#141416] flex items-center gap-2">
              <button
                type="button"
                disabled={isProcessingPdf}
                onClick={() => void rebuildAdobePdf()}
                className="flex-1 py-2 rounded-[4px] bg-[#dc2626] hover:bg-[#b91c1c] text-white text-xs font-mono-code font-bold cursor-pointer disabled:opacity-50"
              >
                {isProcessingPdf ? 'Rendering PDF...' : 'Apply Adobe Pro Tools & Refresh Preview'}
              </button>
            </div>
          </div>

          {/* Right Live PDF Preview Pane (7 cols) */}
          <div className="xl:col-span-7 bg-[#0D0D0E] flex flex-col min-h-[580px]">
            <div className="px-4 py-2 border-b border-[var(--border)] flex items-center justify-between text-[11px] font-mono-code text-[var(--ink-muted)]">
              <span>Live Adobe Pro PDF Preview ({pdfPageCount} page{pdfPageCount === 1 ? '' : 's'})</span>
              <div className="flex items-center gap-2">
                {pdfFinalBytes && (
                  <span className="tabular-nums">{Math.max(1, Math.round(pdfFinalBytes.byteLength / 1024))} KB</span>
                )}
                <button
                  type="button"
                  onClick={handleDownloadFinalPdf}
                  className="text-[var(--accent)] hover:underline font-bold cursor-pointer"
                >
                  Download PDF
                </button>
              </div>
            </div>
            {pdfPreviewUrl ? (
              <iframe
                title="Adobe Pro PDF Live Preview"
                src={pdfPreviewUrl}
                className="w-full flex-1 min-h-[560px] bg-neutral-800 border-0"
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[var(--ink-muted)] gap-2">
                <BookOpen className="w-6 h-6 text-[var(--accent)]" />
                <span>Click &ldquo;Apply Adobe Pro Tools &amp; Refresh Preview&rdquo; to generate live PDF preview.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
