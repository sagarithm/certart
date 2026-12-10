'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildCertificateFilename,
  clonePresetDesign,
  createSyntheticDirectorSignature,
  loadHtmlImage,
  pickSaveDirectory,
  pickZipFileHandle,
  renderSingleCertificateBlob,
  runBatchExport,
  supportsDirectoryExport,
  triggerBlobDownload,
} from '@/lib/cert/batchExport';
import {
  analyzeRoster,
  buildManifestCsv,
  CERT_SAMPLE_CSV_ROSTER,
  deduplicateRosterInput,
  parseRecipientInput,
} from '@/lib/cert/csvParser';
import { parseStudioConfig, serializeStudioConfig } from '@/lib/cert/configIO';
import {
  CERT_INDUSTRY_FILTERS,
  CERT_INK_SWATCHES,
  CERT_PRESET_LIST,
  CERT_PRESETS,
  CERT_SAMPLE_ROSTER,
} from '@/lib/cert/presets';
import {
  computeSnapCoordinate,
  extractTemplateInkColor,
  hitTestRenderedLayer,
  renderCertificateToCanvas,
  type CertStudioDesign,
  type RenderedLayerBox,
} from '@/lib/cert/renderer';
import { buildProcessedSignatureCanvas } from '@/lib/cert/signatureProcessor';
import type {
  CertIndustry,
  DateFormatPreset,
  ExportFormat,
  FontChoice,
  LayerKey,
  TemplatePresetId,
  TextAlign,
  TextLayerConfig,
  TextLayerKey,
} from '@/lib/cert/types';
import { safeFileSlug } from '@/lib/cert/zipWriter';
import { SGR_COLORS, SGR_DRAFT_STORAGE_KEY } from '@/lib/tokens';
import { getCertificateStatus, type CertStatusIndicator } from '@/lib/cert/status';
import { SgrColorField } from '@/components/studio/SgrColorField';
import { SgrDatePicker } from '@/components/studio/SgrDatePicker';
import { SgrFileDropzone } from '@/components/studio/SgrFileDropzone';
import { SgrRecipientStepper } from '@/components/studio/SgrRecipientStepper';
import {
  SgrSegmentedControl,
  type SgrSegmentedOption,
} from '@/components/studio/SgrSegmentedControl';
import { SgrSelect, type SgrSelectOption } from '@/components/studio/SgrSelect';
import { SgrSignaturePad } from '@/components/studio/SgrSignaturePad';
import { SgrStatusBadge } from '@/components/studio/SgrStatusBadge';
import { SgrStudioSection } from '@/components/studio/SgrStudioSection';
import { SgrTimePicker } from '@/components/studio/SgrTimePicker';
import { SgrTrackSlider } from '@/components/studio/SgrTrackSlider';

const PREVIEW_W = 1400;
const PREVIEW_H = 988;

const STUDIO_TAB_OPTIONS: readonly SgrSegmentedOption<number>[] = [
  { value: 0, label: 'Template' },
  { value: 1, label: 'Layers' },
  { value: 2, label: 'Sign & QR' },
  { value: 3, label: 'Batch' },
];

const ALIGN_OPTIONS: readonly SgrSegmentedOption<TextAlign>[] = [
  { value: 'left', label: 'left' },
  { value: 'center', label: 'center' },
  { value: 'right', label: 'right' },
];

const LAYER_LABELS: Record<TextLayerKey, string> = {
  name: 'Recipient',
  subtitle: 'Citation',
  date: 'Date',
  credentialId: 'Cred ID',
};

const FONT_OPTIONS: Array<{ id: FontChoice; label: string }> = [
  { id: 'sans', label: 'Sans' },
  { id: 'mono', label: 'Mono' },
  { id: 'serif', label: 'Serif' },
  { id: 'italic-serif', label: 'Italic' },
];

const FORMAT_OPTIONS: readonly SgrSegmentedOption<ExportFormat>[] = [
  { value: 'png', label: 'PNG' },
  { value: 'webp', label: 'WEBP' },
  { value: 'jpeg', label: 'JPG' },
  { value: 'pdf', label: 'PDF' },
];

const DATE_FORMAT_OPTIONS: readonly SgrSelectOption<DateFormatPreset>[] = [
  { value: 'long', label: 'December 9, 2026' },
  { value: 'short', label: 'Dec 9, 2026' },
  { value: 'iso', label: '2026-12-09' },
  { value: 'dmy', label: '09/12/2026' },
  { value: 'mdy', label: '12/09/2026' },
  { value: 'custom', label: 'Custom Text / Time' },
];

const SCALE_OPTIONS: readonly SgrSegmentedOption<number>[] = [
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
  { value: 3, label: '3×' },
];

function isValidPresetId(value: string | null): value is TemplatePresetId {
  return value !== null && value in CERT_PRESETS;
}

export function SgrCertStudioWorkspace() {
  const initialPreset = CERT_PRESETS['editorial-lilac'];

  const [presetId, setPresetId] = useState<TemplatePresetId>('editorial-lilac');
  const [industryFilter, setIndustryFilter] = useState<'All' | CertIndustry>('All');
  const [design, setDesign] = useState<CertStudioDesign>(() => clonePresetDesign(initialPreset));
  const [activeTab, setActiveTab] = useState<number>(0);
  const [closedSections, setClosedSections] = useState<[boolean, boolean, boolean, boolean]>([
    false,
    false,
    false,
    false,
  ]);
  const [activeLayer, setActiveLayer] = useState<TextLayerKey>('name');
  const [selectedCanvasLayer, setSelectedCanvasLayer] = useState<LayerKey | null>('name');

  // Template background state
  const [customBgMeta, setCustomBgMeta] = useState<{
    name: string;
    sizeLabel: string;
    ext: string;
    previewUrl: string;
    width: number;
    height: number;
  } | null>(null);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);

  // Signature source + preview state
  const [signatureRawSource, setSignatureRawSource] = useState<
    HTMLImageElement | HTMLCanvasElement | null
  >(null);
  const [signatureMeta, setSignatureMeta] = useState<{
    name: string;
    ext: string;
    previewUrl: string;
  } | null>(null);
  const [signPadOpen, setSignPadOpen] = useState(false);
  const [customFontMeta, setCustomFontMeta] = useState<string | null>(null);

  // Batch roster & campaign date/time settings
  const [rosterInput, setRosterInput] = useState<string>(CERT_SAMPLE_ROSTER);
  const [defaultSubtitle, setDefaultSubtitle] = useState<string>(initialPreset.defaultSubtitle);
  const [defaultDate, setDefaultDate] = useState<string>('2026-12-09');
  const [dateFormat, setDateFormat] = useState<DateFormatPreset>('long');
  const [customDateText, setCustomDateText] = useState<string>('December 9, 2026 · 02:30 PM IST');
  const [includeTime, setIncludeTime] = useState<boolean>(false);
  const [defaultTime, setDefaultTime] = useState<string>('14:30');
  const [timezoneLabel, setTimezoneLabel] = useState<string>('UTC');
  const [idPrefix, setIdPrefix] = useState<string>('CERT-2026-');
  const [recipientIndex, setRecipientIndex] = useState<number>(0);

  // Export & status diagnostics (shown only when warn/bad, like QRArt)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [exportScale, setExportScale] = useState<number>(1);
  const [actionIssue, setActionIssue] = useState<CertStatusIndicator | null>(null);
  const [batchProgress, setBatchProgress] = useState<{
    active: boolean;
    done: number;
    total: number;
    label: string;
  } | null>(null);
  const [folderExportSupported, setFolderExportSupported] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controlsRef = useRef<HTMLElement | null>(null);
  const scrollThumbRef = useRef<HTMLDivElement | null>(null);
  const customBgUrlRef = useRef<string | null>(null);
  const customSigUrlRef = useRef<string | null>(null);
  const renderedBoxesRef = useRef<RenderedLayerBox[]>([]);
  const cancelBatchRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number | null;
    layer: LayerKey | null;
    offsetX: number;
    offsetY: number;
    snapX: boolean;
    snapY: boolean;
  }>({
    pointerId: null,
    layer: null,
    offsetX: 0,
    offsetY: 0,
    snapX: false,
    snapY: false,
  });
  const [draggingUi, setDraggingUi] = useState(false);
  const [snapGuides, setSnapGuides] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [renderOverflow, setRenderOverflow] = useState<TextLayerKey[]>([]);

  const applyPreset = useCallback((id: TemplatePresetId) => {
    const nextPreset = CERT_PRESETS[id];
    setPresetId(id);
    setDesign((prev) => ({
      ...clonePresetDesign(nextPreset),
      customFontName: prev.customFontName,
    }));
    setDefaultSubtitle(nextPreset.defaultSubtitle);
    if (customBgUrlRef.current) {
      URL.revokeObjectURL(customBgUrlRef.current);
      customBgUrlRef.current = null;
    }
    setCustomBgMeta(null);
    setActionIssue(null);
  }, []);

  // Hydrate URL ?template= or local draft + initialize synthetic signature stroke & capability check
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setFolderExportSupported(supportsDirectoryExport());

      const params = new URLSearchParams(window.location.search);
      const paramTemplate = params.get('template');
      if (isValidPresetId(paramTemplate)) {
        applyPreset(paramTemplate);
      } else {
        try {
          const rawDraft = localStorage.getItem(SGR_DRAFT_STORAGE_KEY);
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as Record<string, unknown>;
            if (typeof parsed.version === 'number') {
              const restored = parseStudioConfig(rawDraft);
              if (restored) {
                setPresetId(restored.presetId);
                setDesign((prev) => ({
                  ...restored.design,
                  customFontName: prev.customFontName,
                }));
                setDefaultSubtitle(restored.defaultSubtitle);
                setDefaultDate(restored.defaultDate);
                setDateFormat(restored.dateFormat);
                setCustomDateText(restored.customDateText);
                setIncludeTime(restored.includeTime);
                setDefaultTime(restored.defaultTime);
                setTimezoneLabel(restored.timezoneLabel);
                setIdPrefix(restored.idPrefix);
              }
            } else if (
              typeof parsed.presetId === 'string' &&
              isValidPresetId(parsed.presetId)
            ) {
              applyPreset(parsed.presetId);
            }
            if (typeof parsed.rosterInput === 'string' && parsed.rosterInput.trim()) {
              setRosterInput(parsed.rosterInput);
            }
            if (typeof parsed.idPrefix === 'string' && parsed.idPrefix.trim()) {
              setIdPrefix(parsed.idPrefix);
            }
            if (typeof parsed.defaultDate === 'string' && parsed.defaultDate.trim()) {
              setDefaultDate(parsed.defaultDate);
            }
          }
        } catch {
          // Ignore corrupt draft
        }
      }

      const demoSig = createSyntheticDirectorSignature();
      setSignatureRawSource(demoSig);
      setSignatureMeta({
        name: 'Demo Director.png',
        ext: 'SIG',
        previewUrl: demoSig.toDataURL('image/png'),
      });
    });

    return () => {
      active = false;
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
      if (customSigUrlRef.current) URL.revokeObjectURL(customSigUrlRef.current);
    };
  }, [applyPreset]);

  // Persist full studio draft settings locally
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const serialized = serializeStudioConfig({
          presetId,
          design,
          defaultSubtitle,
          defaultDate,
          dateFormat,
          customDateText,
          includeTime,
          defaultTime,
          timezoneLabel,
          idPrefix,
        });
        const draftObj = JSON.parse(serialized) as Record<string, unknown>;
        draftObj.rosterInput = rosterInput.slice(0, 20000);
        localStorage.setItem(SGR_DRAFT_STORAGE_KEY, JSON.stringify(draftObj));
      } catch {
        // Ignore quota limits
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    presetId,
    design,
    defaultSubtitle,
    defaultDate,
    dateFormat,
    customDateText,
    includeTime,
    defaultTime,
    timezoneLabel,
    idPrefix,
    rosterInput,
  ]);

  // Load built-in or custom background image whenever presetId or customBgMeta changes
  useEffect(() => {
    let cancelled = false;
    const targetUrl = customBgMeta?.previewUrl ?? CERT_PRESETS[presetId].image;
    loadHtmlImage(targetUrl)
      .then((img) => {
        if (!cancelled) setBgImage(img);
      })
      .catch(() => {
        if (!cancelled) setBgImage(null);
      });
    return () => {
      cancelled = true;
    };
  }, [presetId, customBgMeta]);

  // Derive processed signature canvas (white knockout + ink tint)
  const processedSignatureCanvas = useMemo(() => {
    if (!signatureRawSource || !design.signature.visible) return null;
    if (typeof document === 'undefined') return null;
    return buildProcessedSignatureCanvas(signatureRawSource, {
      removeWhiteBg: design.signature.removeWhiteBg,
      whiteThreshold: design.signature.whiteThreshold,
      inkTint: design.signature.inkTint,
    });
  }, [
    signatureRawSource,
    design.signature.visible,
    design.signature.removeWhiteBg,
    design.signature.whiteThreshold,
    design.signature.inkTint,
  ]);

  // Parse recipient roster
  const records = useMemo(
    () =>
      parseRecipientInput(rosterInput, {
        defaultSubtitle,
        defaultDate,
        dateFormat,
        customDateText,
        includeTime,
        defaultTime,
        timezoneLabel,
        idPrefix,
        verifyBaseUrl: design.qrCode.baseUrl,
      }),
    [
      rosterInput,
      defaultSubtitle,
      defaultDate,
      dateFormat,
      customDateText,
      includeTime,
      defaultTime,
      timezoneLabel,
      idPrefix,
      design.qrCode.baseUrl,
    ]
  );

  const safeIndex = records.length === 0 ? 0 : Math.min(recipientIndex, records.length - 1);
  const currentRecord = useMemo(
    () =>
      records[safeIndex] ?? {
        index: 0,
        name: 'Recipient Name',
        subtitle: defaultSubtitle,
        date: defaultDate,
        credentialId: `${idPrefix}-0001`,
        verifyUrl: `${design.qrCode.baseUrl}${idPrefix}-0001`,
        custom: {},
      },
    [records, safeIndex, defaultSubtitle, defaultDate, idPrefix, design.qrCode.baseUrl]
  );

  const diagnostics = useMemo(() => analyzeRoster(records), [records]);

  const canvasDims = useMemo(() => {
    const baseW = customBgMeta?.width ?? 1600;
    const baseH = customBgMeta?.height ?? 1130;
    return {
      width: Math.round(baseW * exportScale),
      height: Math.round(baseH * exportScale),
    };
  }, [customBgMeta, exportScale]);

  const previewDims = useMemo(() => {
    if (customBgMeta && customBgMeta.width > 0 && customBgMeta.height > 0) {
      const aspect = customBgMeta.height / customBgMeta.width;
      return {
        width: PREVIEW_W,
        height: Math.max(600, Math.min(2000, Math.round(PREVIEW_W * aspect))),
      };
    }
    return { width: PREVIEW_W, height: PREVIEW_H };
  }, [customBgMeta]);

  // Main live preview canvas renderer + font readiness re-draw
  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = previewDims.width;
    canvas.height = previewDims.height;

    const { report, boxes } = renderCertificateToCanvas(canvas, {
      width: previewDims.width,
      height: previewDims.height,
      background: bgImage,
      signatureCanvas: processedSignatureCanvas,
      record: currentRecord,
      design,
      fallbackBg: CERT_PRESETS[presetId].isDark ? '#111111' : SGR_COLORS.bone,
      overlay: {
        selectedLayer: selectedCanvasLayer,
        dragging: draggingUi,
        snapX: snapGuides.x,
        snapY: snapGuides.y,
        accentColor: SGR_COLORS.spark,
      },
    });
    renderedBoxesRef.current = boxes;
    queueMicrotask(() => {
      setRenderOverflow((prev) =>
        prev.length === report.overflowed.length &&
        prev.every((key, index) => key === report.overflowed[index])
          ? prev
          : report.overflowed
      );
    });
  }, [
    previewDims.width,
    previewDims.height,
    bgImage,
    processedSignatureCanvas,
    currentRecord,
    design,
    presetId,
    selectedCanvasLayer,
    draggingUi,
    snapGuides.x,
    snapGuides.y,
  ]);

  useEffect(() => {
    let active = true;
    drawPreview();
    if (typeof document !== 'undefined' && document.fonts) {
      void Promise.all([
        document.fonts.load('400 16px "Departure Mono"'),
        document.fonts.load('500 24px "General Sans"'),
        document.fonts.load('700 48px "General Sans"'),
        document.fonts.ready,
      ]).then(() => {
        if (active) drawPreview();
      });
    }
    return () => {
      active = false;
    };
  }, [drawPreview]);

  // Custom subtle scroll thumb synced with .sgr-controls
  useEffect(() => {
    const controls = controlsRef.current;
    const thumb = scrollThumbRef.current;
    if (!controls || !thumb) return;

    const syncThumb = () => {
      const h = controls.scrollHeight;
      const c = controls.clientHeight;
      if (h <= c + 2) {
        controls.classList.add('no-scroll');
        return;
      }
      controls.classList.remove('no-scroll');
      const track = Math.max(20, c - 16);
      const thumbH = Math.max(32, (c / h) * track);
      const top = 8 + (controls.scrollTop / Math.max(1, h - c)) * (track - thumbH);
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translateY(${top}px)`;
    };

    syncThumb();
    controls.addEventListener('scroll', syncThumb, { passive: true });
    window.addEventListener('resize', syncThumb, { passive: true });
    return () => {
      controls.removeEventListener('scroll', syncThumb);
      window.removeEventListener('resize', syncThumb);
    };
  }, [design, activeLayer, signPadOpen, activeTab]);

  // Handlers for updating text layer configs cleanly
  const updateLayer = useCallback(
    <K extends keyof TextLayerConfig>(key: TextLayerKey, field: K, value: TextLayerConfig[K]) => {
      setDesign((prev) => ({
        ...prev,
        layers: {
          ...prev.layers,
          [key]: {
            ...prev.layers[key],
            [field]: value,
          },
        },
      }));
    },
    []
  );

  const handleGlobalInkPalette = useCallback((hex: string) => {
    setDesign((prev) => ({
      ...prev,
      layers: {
        ...prev.layers,
        name: { ...prev.layers.name, color: hex },
        date: { ...prev.layers.date, color: hex },
      },
      signature: {
        ...prev.signature,
        inkTint: hex,
      },
      qrCode: {
        ...prev.qrCode,
        fgColor: hex,
      },
    }));
  }, []);

  const handleTemplateUpload = async (file: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(url);
      if (customBgUrlRef.current) URL.revokeObjectURL(customBgUrlRef.current);
      customBgUrlRef.current = url;
      const ext = (file.name.split('.').pop() || 'IMG').toUpperCase().slice(0, 4);
      setCustomBgMeta({
        name: file.name,
        sizeLabel: `${img.naturalWidth}×${img.naturalHeight}`,
        ext,
        previewUrl: url,
        width: img.naturalWidth || 1600,
        height: img.naturalHeight || 1130,
      });
      setBgImage(img);
      const autoInk = extractTemplateInkColor(img);
      handleGlobalInkPalette(autoInk);
      setActionIssue(null);
    } catch {
      URL.revokeObjectURL(url);
      setActionIssue({
        level: 'bad',
        label: 'Template failed',
        title: 'Could not read uploaded template image.',
      });
    }
  };

  const handleSignatureUpload = async (file: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(url);
      if (customSigUrlRef.current) URL.revokeObjectURL(customSigUrlRef.current);
      customSigUrlRef.current = url;
      setSignatureRawSource(img);
      setSignatureMeta({
        name: file.name,
        ext: (file.name.split('.').pop() || 'SIG').toUpperCase().slice(0, 4),
        previewUrl: url,
      });
      setDesign((prev) => ({
        ...prev,
        signature: { ...prev.signature, visible: true },
      }));
      setSignPadOpen(false);
      setActionIssue(null);
    } catch {
      URL.revokeObjectURL(url);
      setActionIssue({
        level: 'bad',
        label: 'Signature failed',
        title: 'Could not decode signature image.',
      });
    }
  };

  const handleCustomFontUpload = async (file: File) => {
    if (!file) return;
    try {
      const familyName = `CertCustom_${Date.now()}`;
      const buf = await file.arrayBuffer();
      const face = new FontFace(familyName, buf);
      const loaded = await face.load();
      document.fonts.add(loaded);
      setCustomFontMeta(file.name);
      setDesign((prev) => ({
        ...prev,
        customFontName: familyName,
        layers: {
          ...prev.layers,
          [activeLayer]: {
            ...prev.layers[activeLayer],
            font: 'custom',
          },
        },
      }));
      setActionIssue(null);
    } catch {
      setActionIssue({
        level: 'bad',
        label: 'Invalid font',
        title: 'Upload a valid TTF, OTF, or WOFF2 font file.',
      });
    }
  };

  const handleCsvFileImport = async (file: File) => {
    if (!file) return;
    const text = await file.text();
    if (!text.trim()) {
      setActionIssue({
        level: 'warn',
        label: 'Empty file',
        title: 'Uploaded spreadsheet file was empty.',
      });
      return;
    }
    setRosterInput(text.trim());
    setRecipientIndex(0);
    setActionIssue(null);
  };

  const handleSingleDownload = async () => {
    try {
      const blob = await renderSingleCertificateBlob({
        record: currentRecord,
        design,
        width: canvasDims.width,
        height: canvasDims.height,
        format: exportFormat,
        background: bgImage,
        signatureCanvas: processedSignatureCanvas,
        fallbackBg: CERT_PRESETS[presetId].isDark ? '#111111' : SGR_COLORS.bone,
      });
      const filename = buildCertificateFilename(currentRecord, exportFormat);
      triggerBlobDownload(blob, filename);
      setActionIssue(null);
    } catch {
      setActionIssue({
        level: 'bad',
        label: 'Export failed',
        title: 'Failed to export certificate.',
      });
    }
  };

  const handleBatchDownload = async (useFolder = false) => {
    if (records.length === 0) return;
    const batchSlug = safeFileSlug(idPrefix || presetId, 'certart');

    let directoryHandle = null;
    let zipFileHandle = null;

    try {
      if (useFolder) {
        directoryHandle = await pickSaveDirectory();
        if (!directoryHandle) return;
      } else if (exportFormat !== 'pdf' && records.length > 250) {
        zipFileHandle = await pickZipFileHandle(`${batchSlug}-certificates.zip`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setActionIssue({
          level: 'warn',
          label: 'Save canceled',
          title: 'Save dialog dismissed.',
        });
        return;
      }
    }

    const batchFormat: ExportFormat = !useFolder && exportFormat === 'pdf' ? 'multipage-pdf' : exportFormat;
    cancelBatchRef.current = false;
    setActionIssue(null);
    setBatchProgress({ active: true, done: 0, total: records.length, label: 'Starting...' });

    try {
      const result = await runBatchExport({
        records,
        design,
        width: canvasDims.width,
        height: canvasDims.height,
        format: batchFormat,
        background: bgImage,
        signatureCanvas: processedSignatureCanvas,
        fallbackBg: CERT_PRESETS[presetId].isDark ? '#111111' : SGR_COLORS.bone,
        batchSlug,
        directoryHandle,
        zipFileHandle,
        onProgress: (done, total, label) => {
          setBatchProgress({ active: true, done, total, label });
        },
        isCancelled: () => cancelBatchRef.current,
      });

      setBatchProgress(null);
      if (result.cancelled) {
        setActionIssue({
          level: 'warn',
          label: 'Batch stopped',
          title: `Stopped after ${result.exported} of ${records.length} certificates.`,
        });
      } else {
        setActionIssue(null);
      }
    } catch {
      setBatchProgress(null);
      setActionIssue({
        level: 'bad',
        label: 'Batch failed',
        title: 'Batch export interrupted. Check memory or folder permissions.',
      });
    }
  };

  // Interactive preview canvas drag handlers
  const clientToCanvas = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  };

  const getLayerNormalizedCenter = (layer: LayerKey): { x: number; y: number } => {
    if (layer === 'signature') return { x: design.signature.x, y: design.signature.y };
    if (layer === 'qrCode') return { x: design.qrCode.x, y: design.qrCode.y };
    return { x: design.layers[layer].x, y: design.layers[layer].y };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = clientToCanvas(e.clientX, e.clientY);
    const hit = hitTestRenderedLayer(pt.x, pt.y, renderedBoxesRef.current);
    if (!hit) {
      setSelectedCanvasLayer(null);
      return;
    }
    setSelectedCanvasLayer(hit);
    if (hit !== 'signature' && hit !== 'qrCode') {
      setActiveLayer(hit);
    }

    const pos = getLayerNormalizedCenter(hit);
    const centerPxX = pos.x * previewDims.width;
    const centerPxY = pos.y * previewDims.height;

    dragStateRef.current = {
      pointerId: e.pointerId,
      layer: hit,
      offsetX: pt.x - centerPxX,
      offsetY: pt.y - centerPxY,
      snapX: false,
      snapY: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingUi(true);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragStateRef.current;
    if (st.pointerId !== e.pointerId || !st.layer) return;

    const pt = clientToCanvas(e.clientX, e.clientY);
    const rawX = (pt.x - st.offsetX) / previewDims.width;
    const rawY = (pt.y - st.offsetY) / previewDims.height;

    const snapX = computeSnapCoordinate(rawX);
    const snapY = computeSnapCoordinate(rawY);
    setSnapGuides({ x: snapX.snapped, y: snapY.snapped });

    const layer = st.layer;
    setDesign((prev) => {
      if (layer === 'signature') {
        return { ...prev, signature: { ...prev.signature, x: snapX.value, y: snapY.value } };
      }
      if (layer === 'qrCode') {
        return { ...prev, qrCode: { ...prev.qrCode, x: snapX.value, y: snapY.value } };
      }
      return {
        ...prev,
        layers: {
          ...prev.layers,
          [layer]: { ...prev.layers[layer], x: snapX.value, y: snapY.value },
        },
      };
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragStateRef.current.pointerId === e.pointerId) {
      dragStateRef.current.pointerId = null;
      dragStateRef.current.layer = null;
      setDraggingUi(false);
      setSnapGuides({ x: false, y: false });
    }
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === '[') {
      e.preventDefault();
      setRecipientIndex((idx) => (idx - 1 + records.length) % Math.max(1, records.length));
      return;
    }
    if (e.key === ']') {
      e.preventDefault();
      setRecipientIndex((idx) => (idx + 1) % Math.max(1, records.length));
      return;
    }
    if (!selectedCanvasLayer) return;
    const step = e.shiftKey ? 0.02 : 0.005;
    let dx = 0;
    let dy = 0;
    if (e.key === 'ArrowLeft') dx = -step;
    else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step;
    else if (e.key === 'ArrowDown') dy = step;
    else return;

    e.preventDefault();
    const cur = getLayerNormalizedCenter(selectedCanvasLayer);
    const nx = computeSnapCoordinate(cur.x + dx, 0.003);
    const ny = computeSnapCoordinate(cur.y + dy, 0.003);
    setDesign((prev) => {
      if (selectedCanvasLayer === 'signature') {
        return { ...prev, signature: { ...prev.signature, x: nx.value, y: ny.value } };
      }
      if (selectedCanvasLayer === 'qrCode') {
        return { ...prev, qrCode: { ...prev.qrCode, x: nx.value, y: ny.value } };
      }
      return {
        ...prev,
        layers: {
          ...prev.layers,
          [selectedCanvasLayer]: {
            ...prev.layers[selectedCanvasLayer],
            x: nx.value,
            y: ny.value,
          },
        },
      };
    });
  };

  const handleImportConfigFile = async (file: File) => {
    const raw = await file.text();
    const restored = parseStudioConfig(raw);
    if (!restored) {
      setActionIssue({
        level: 'bad',
        label: 'Invalid config',
        title: 'Selected file is not a valid CertArt JSON config.',
      });
      return;
    }
    setPresetId(restored.presetId);
    setDesign((prev) => ({
      ...restored.design,
      customFontName: prev.customFontName,
    }));
    setDefaultSubtitle(restored.defaultSubtitle);
    setDefaultDate(restored.defaultDate);
    setDateFormat(restored.dateFormat);
    setCustomDateText(restored.customDateText);
    setIncludeTime(restored.includeTime);
    setDefaultTime(restored.defaultTime);
    setTimezoneLabel(restored.timezoneLabel);
    setIdPrefix(restored.idPrefix);
    setActionIssue(null);
  };

  const toggleSection = useCallback((idx: 0 | 1 | 2 | 3) => {
    setClosedSections((prev) => {
      const next: [boolean, boolean, boolean, boolean] = [...prev];
      next[idx] = !next[idx];
      return next;
    });
  }, []);

  const status = useMemo(
    () =>
      getCertificateStatus({
        recordCount: records.length,
        duplicateNames: diagnostics.duplicateNames,
        overflowedLayers: renderOverflow,
        actionIssue,
      }),
    [records.length, diagnostics.duplicateNames, renderOverflow, actionIssue]
  );

  const editingLayer = design.layers[activeLayer];
  const presetDefaults = CERT_PRESETS[presetId];
  const layerDefault = presetDefaults.layers[activeLayer];
  const filteredPresets = useMemo(
    () =>
      industryFilter === 'All'
        ? CERT_PRESET_LIST
        : CERT_PRESET_LIST.filter((p) => p.industry === industryFilter),
    [industryFilter]
  );

  return (
    <div className="sagarithm">
      <main className="sgr-app">
        <div className="sgr-layout">
          <aside className="sgr-controls" ref={controlsRef}>
            <div className="sgr-scroll-thumb" ref={scrollThumbRef} aria-hidden="true" />

            {/* Mobile Tabs */}
            <SgrSegmentedControl
              options={STUDIO_TAB_OPTIONS}
              value={activeTab}
              onChange={setActiveTab}
              ariaLabel="Certificate Studio Panels"
              roleKind="tablist"
              className="sgr-segmented sgr-tabs"
            />

            {/* Section 01: Template & Palette */}
            <SgrStudioSection
              num="01"
              title="Template"
              current={activeTab === 0}
              closed={closedSections[0]}
              onToggle={() => toggleSection(0)}
            >
                  <div className="sgr-field">
                    <div className="sgr-labelrow">
                      <span>Templates</span>
                      <span className="sgr-value">{CERT_PRESETS[presetId].name}</span>
                    </div>
                    <div className="sgr-industry-bar" role="group" aria-label="Filter by industry">
                      {CERT_INDUSTRY_FILTERS.map((ind) => (
                        <button
                          key={ind}
                          type="button"
                          aria-pressed={industryFilter === ind}
                          onClick={() => setIndustryFilter(ind)}
                        >
                          {ind}
                        </button>
                      ))}
                    </div>
                    <div className="sgr-preset-grid" role="group" aria-label="Certificate presets">
                      {filteredPresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className="sgr-preset-card"
                          title={`${preset.name} — ${preset.subtitle}`}
                          aria-pressed={presetId === preset.id && !customBgMeta}
                          onClick={() => applyPreset(preset.id)}
                        >
                          <span
                            className="sgr-preset-dot"
                            style={{ background: preset.accentHex }}
                          />
                          <span className="min-w-0 flex flex-col">
                            <span className="sgr-preset-title">{preset.name}</span>
                            <span className="sgr-preset-sub">{preset.industry}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom template dropzone */}
                  <SgrFileDropzone
                    idleTitle="Drag template here"
                    idleSub="or click to browse · PNG, JPG, SVG…"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    inputAriaLabel="Upload custom certificate background"
                    clearAriaLabel="Clear uploaded template"
                    fileMeta={
                      customBgMeta
                        ? {
                            name: customBgMeta.name,
                            ext: customBgMeta.ext,
                            sub: customBgMeta.sizeLabel,
                            previewUrl: customBgMeta.previewUrl,
                            previewAlt: 'Uploaded template preview',
                          }
                        : null
                    }
                    onFileSelect={(file) => void handleTemplateUpload(file)}
                    onClear={() => {
                      if (customBgUrlRef.current) {
                        URL.revokeObjectURL(customBgUrlRef.current);
                        customBgUrlRef.current = null;
                      }
                      setCustomBgMeta(null);
                    }}
                  />

                  {/* Global ink color */}
                  <div className="sgr-field">
                    <div className="sgr-labelrow">
                      <span>Palette</span>
                      <button
                        type="button"
                        className="sgr-pill-btn"
                        onClick={() => {
                          if (bgImage) handleGlobalInkPalette(extractTemplateInkColor(bgImage));
                        }}
                      >
                        Match template
                      </button>
                    </div>
                    <div className="sgr-swatches" role="group" aria-label="Ink palette swatches">
                      {CERT_INK_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          className="sgr-swatch"
                          title={sw.label}
                          aria-label={`Use ${sw.label}`}
                          aria-pressed={design.layers.name.color.toLowerCase() === sw.hex.toLowerCase()}
                          style={{ background: sw.hex }}
                          onClick={() => handleGlobalInkPalette(sw.hex)}
                        />
                      ))}
                      <SgrColorField
                        label="Custom"
                        ariaLabel="Pick global ink color"
                        value={design.layers.name.color}
                        onChange={handleGlobalInkPalette}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="sgr-file-sub">Layout config</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          className="sgr-pill-btn"
                          title="Export current layer positions, typography, and colors as reusable JSON"
                          onClick={() => {
                            const json = serializeStudioConfig({
                              presetId,
                              design,
                              defaultSubtitle,
                              defaultDate,
                              dateFormat,
                              customDateText,
                              includeTime,
                              defaultTime,
                              timezoneLabel,
                              idPrefix,
                            });
                            triggerBlobDownload(
                              new Blob([json], { type: 'application/json' }),
                              `${safeFileSlug(presetId, 'certart')}-layout.json`
                            );
                          }}
                        >
                          Save JSON
                        </button>
                        <label className="sgr-pill-btn cursor-pointer inline-flex items-center">
                          <span>Load JSON</span>
                          <input
                            type="file"
                            className="sgr-sr-only"
                            accept=".json,application/json"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleImportConfigFile(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
            </SgrStudioSection>

            {/* Section 02: Layers & Typography */}
            <SgrStudioSection
              num="02"
              title="Layers"
              current={activeTab === 1}
              closed={closedSections[1]}
              onToggle={() => toggleSection(1)}
            >
                  <div className="sgr-field">
                    <div className="sgr-kind-grid cols-4" role="group" aria-label="Active text layer">
                      {(Object.keys(LAYER_LABELS) as TextLayerKey[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={activeLayer === key}
                          onClick={() => {
                            setActiveLayer(key);
                            setSelectedCanvasLayer(key);
                          }}
                        >
                          {LAYER_LABELS[key]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="sgr-field">
                    <label className="sgr-switch">
                      <span>Show {LAYER_LABELS[activeLayer]}</span>
                      <input
                        type="checkbox"
                        checked={editingLayer.visible}
                        onChange={(e) => updateLayer(activeLayer, 'visible', e.target.checked)}
                      />
                      <i />
                    </label>
                  </div>

                  <div className="sgr-field">
                    <div className="sgr-labelrow">
                      <span>Typeface</span>
                      <span className="sgr-value">
                        {editingLayer.font === 'custom' && customFontMeta
                          ? customFontMeta
                          : editingLayer.font}
                      </span>
                    </div>
                    <div
                      className={`sgr-kind-grid${design.customFontName ? ' cols-dense' : ' cols-4'}`}
                      role="group"
                      aria-label="Font family"
                      style={{
                        gridTemplateColumns: `repeat(${design.customFontName ? 5 : 4}, minmax(0, 1fr))`,
                      }}
                    >
                      {FONT_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={editingLayer.font === opt.id}
                          onClick={() => updateLayer(activeLayer, 'font', opt.id)}
                        >
                          {opt.label}
                        </button>
                      ))}
                      {design.customFontName && (
                        <button
                          type="button"
                          aria-pressed={editingLayer.font === 'custom'}
                          onClick={() => updateLayer(activeLayer, 'font', 'custom')}
                        >
                          File
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <label className="sgr-pill-btn cursor-pointer inline-flex items-center">
                        <span>+ Upload TTF/WOFF2</span>
                        <input
                          type="file"
                          className="sgr-sr-only"
                          accept=".ttf,.otf,.woff,.woff2"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleCustomFontUpload(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className={`sgr-pill-btn${editingLayer.uppercase ? ' active' : ''}`}
                        onClick={() => updateLayer(activeLayer, 'uppercase', !editingLayer.uppercase)}
                      >
                        Uppercase
                      </button>
                    </div>
                  </div>

                  <div className="sgr-field">
                    <div className="sgr-labelrow" style={{ flexWrap: 'wrap', gap: 8 }}>
                      <span>Align &amp; Ink</span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          className="sgr-pill-btn"
                          title="Snap horizontal position to exact center (50%)"
                          onClick={() => updateLayer(activeLayer, 'x', 0.5)}
                        >
                          Center X
                        </button>
                        <button
                          type="button"
                          className="sgr-pill-btn"
                          title={`Reset ${LAYER_LABELS[activeLayer]} layout & style to preset defaults`}
                          onClick={() =>
                            setDesign((prev) => ({
                              ...prev,
                              layers: {
                                ...prev.layers,
                                [activeLayer]: { ...presetDefaults.layers[activeLayer] },
                              },
                            }))
                          }
                        >
                          Reset
                        </button>
                        <SgrColorField
                          label={editingLayer.color}
                          ariaLabel={`${LAYER_LABELS[activeLayer]} color`}
                          value={editingLayer.color}
                          onChange={(hex) => updateLayer(activeLayer, 'color', hex)}
                        />
                      </div>
                    </div>
                    <SgrSegmentedControl
                      options={ALIGN_OPTIONS}
                      value={editingLayer.align}
                      onChange={(align) => updateLayer(activeLayer, 'align', align)}
                      ariaLabel="Text alignment"
                    />
                  </div>

                  <div className="sgr-sliders">
                    <SgrTrackSlider
                      id={`sgr-${activeLayer}-size`}
                      label="Size"
                      value={editingLayer.fontSizePct}
                      defaultValue={layerDefault.fontSizePct}
                      min={0.9}
                      max={7.5}
                      step={0.1}
                      unit="%"
                      onChange={(val) => updateLayer(activeLayer, 'fontSizePct', val)}
                    />
                    <SgrTrackSlider
                      id={`sgr-${activeLayer}-width`}
                      label="Max Width"
                      value={Math.round(editingLayer.maxWidth * 100)}
                      defaultValue={Math.round(layerDefault.maxWidth * 100)}
                      min={15}
                      max={92}
                      step={1}
                      unit="%"
                      onChange={(val) => updateLayer(activeLayer, 'maxWidth', val / 100)}
                    />
                    <SgrTrackSlider
                      id={`sgr-${activeLayer}-x`}
                      label="Position X"
                      value={Math.round(editingLayer.x * 100)}
                      defaultValue={Math.round(layerDefault.x * 100)}
                      min={5}
                      max={95}
                      step={1}
                      unit="%"
                      onChange={(val) => updateLayer(activeLayer, 'x', val / 100)}
                    />
                    <SgrTrackSlider
                      id={`sgr-${activeLayer}-y`}
                      label="Position Y"
                      value={Math.round(editingLayer.y * 100)}
                      defaultValue={Math.round(layerDefault.y * 100)}
                      min={5}
                      max={95}
                      step={1}
                      unit="%"
                      onChange={(val) => updateLayer(activeLayer, 'y', val / 100)}
                    />
                  </div>
            </SgrStudioSection>

            {/* Section 03: Signature & Verification QR */}
            <SgrStudioSection
              num="03"
              title="Sign & QR"
              current={activeTab === 2}
              closed={closedSections[2]}
              onToggle={() => toggleSection(2)}
            >
                  <div className="sgr-field">
                    <label className="sgr-switch">
                      <span>Show Signature</span>
                      <input
                        type="checkbox"
                        checked={design.signature.visible}
                        onChange={(e) =>
                          setDesign((prev) => ({
                            ...prev,
                            signature: { ...prev.signature, visible: e.target.checked },
                          }))
                        }
                      />
                      <i />
                    </label>
                  </div>

                  <SgrFileDropzone
                    idleTitle="Drag signature here"
                    idleSub="or click to browse · PNG, JPG, SVG…"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    inputAriaLabel="Upload signature image"
                    clearAriaLabel="Hide signature"
                    fileMeta={
                      signatureMeta
                        ? {
                            name: signatureMeta.name,
                            ext: signatureMeta.ext,
                            sub: design.signature.removeWhiteBg
                              ? 'Paper bg knocked out'
                              : 'Original alpha',
                            previewUrl: signatureMeta.previewUrl,
                            previewAlt: 'Signature thumbnail',
                          }
                        : null
                    }
                    onFileSelect={(file) => void handleSignatureUpload(file)}
                    onClear={() => {
                      setSignatureMeta(null);
                      setSignatureRawSource(null);
                      setDesign((prev) => ({
                        ...prev,
                        signature: { ...prev.signature, visible: false },
                      }));
                    }}
                  />

                  <div className="flex items-center justify-between gap-2 mt-2">
                    <button
                      type="button"
                      className={`sgr-pill-btn${signPadOpen ? ' active' : ''}`}
                      onClick={() => setSignPadOpen((open) => !open)}
                    >
                      {signPadOpen ? 'Close Draw Pad' : 'Draw Signature'}
                    </button>
                    <label className="sgr-switch" style={{ gap: 8 }}>
                      <small>Knockout White BG</small>
                      <input
                        type="checkbox"
                        checked={design.signature.removeWhiteBg}
                        onChange={(e) =>
                          setDesign((prev) => ({
                            ...prev,
                            signature: { ...prev.signature, removeWhiteBg: e.target.checked },
                          }))
                        }
                      />
                      <i />
                    </label>
                  </div>

                  {signPadOpen && (
                    <SgrSignaturePad
                      onClose={() => setSignPadOpen(false)}
                      onApply={(trimmedCanvas, label) => {
                        setSignatureRawSource(trimmedCanvas);
                        setSignatureMeta({
                          name: label,
                          ext: 'PAD',
                          previewUrl: trimmedCanvas.toDataURL('image/png'),
                        });
                        setDesign((prev) => ({
                          ...prev,
                          signature: { ...prev.signature, visible: true },
                        }));
                        setSignPadOpen(false);
                        setActionIssue(null);
                      }}
                    />
                  )}

                  {design.signature.visible && (
                    <div className="sgr-sliders">
                      {design.signature.removeWhiteBg && (
                        <SgrTrackSlider
                          id="sgr-sig-threshold"
                          label="BG Knockout"
                          value={design.signature.whiteThreshold}
                          defaultValue={presetDefaults.signature.whiteThreshold}
                          min={110}
                          max={250}
                          step={5}
                          unit="px"
                          onChange={(val) =>
                            setDesign((prev) => ({
                              ...prev,
                              signature: { ...prev.signature, whiteThreshold: val },
                            }))
                          }
                        />
                      )}
                      <SgrTrackSlider
                        id="sgr-sig-scale"
                        label="Signature Width"
                        value={Math.round(design.signature.maxWidth * 100)}
                        defaultValue={Math.round(presetDefaults.signature.maxWidth * 100)}
                        min={6}
                        max={40}
                        step={1}
                        unit="%"
                        onChange={(val) =>
                          setDesign((prev) => ({
                            ...prev,
                            signature: { ...prev.signature, maxWidth: val / 100 },
                          }))
                        }
                      />
                    </div>
                  )}

                  <div className="sgr-field" style={{ paddingTop: 6 }}>
                    <label className="sgr-switch">
                      <span>Verification QR Badge</span>
                      <input
                        type="checkbox"
                        checked={design.qrCode.visible}
                        onChange={(e) =>
                          setDesign((prev) => ({
                            ...prev,
                            qrCode: { ...prev.qrCode, visible: e.target.checked },
                          }))
                        }
                      />
                      <i />
                    </label>
                  </div>

                  {design.qrCode.visible && (
                    <>
                      <div className="sgr-field">
                        <label className="sgr-labelrow" htmlFor="sgr-verify-url">
                          <span>Verify URL Prefix</span>
                        </label>
                        <input
                          id="sgr-verify-url"
                          type="url"
                          value={design.qrCode.baseUrl}
                          placeholder="Optional: https://yourdomain.com/verify?id="
                          onChange={(e) =>
                            setDesign((prev) => ({
                              ...prev,
                              qrCode: { ...prev.qrCode, baseUrl: e.target.value },
                            }))
                          }
                        />
                        <p className="sgr-hint">
                          Optional URL placed before each Cred ID so scans open your verification page. Leave blank to encode the ID alone.
                        </p>
                      </div>
                      <div className="sgr-sliders">
                        <SgrTrackSlider
                          id="sgr-qr-size"
                          label="QR Badge Size"
                          value={design.qrCode.sizePct}
                          defaultValue={presetDefaults.qrCode.sizePct}
                          min={4}
                          max={16}
                          step={0.5}
                          unit="%"
                          onChange={(val) =>
                            setDesign((prev) => ({
                              ...prev,
                              qrCode: { ...prev.qrCode, sizePct: val },
                            }))
                          }
                        />
                      </div>
                    </>
                  )}
            </SgrStudioSection>

            {/* Section 04: Batch Roster & Export */}
            <SgrStudioSection
              num="04"
              title="Batch"
              current={activeTab === 3}
              closed={closedSections[3]}
              onToggle={() => toggleSection(3)}
            >
                  <div className="sgr-field">
                    <label className="sgr-labelrow" htmlFor="sgr-default-subtitle">
                      <span>Citation</span>
                    </label>
                    <input
                      id="sgr-default-subtitle"
                      type="text"
                      value={defaultSubtitle}
                      onChange={(e) => setDefaultSubtitle(e.target.value)}
                      placeholder="FOR COMPLETION OF..."
                    />
                  </div>

                  {(design.layers.credentialId.visible || design.qrCode.visible) ? (
                    <div className="sgr-field-row" style={{ marginTop: 10 }}>
                      <div className="sgr-field" style={{ marginTop: 0 }}>
                        <label className="sgr-labelrow" htmlFor="sgr-date-format">
                          <span>Date Format</span>
                        </label>
                        <SgrSelect
                          id="sgr-date-format"
                          value={dateFormat}
                          options={DATE_FORMAT_OPTIONS}
                          onChange={setDateFormat}
                          ariaLabel="Date format"
                        />
                      </div>
                      <div className="sgr-field" style={{ marginTop: 0 }}>
                        <label className="sgr-labelrow" htmlFor="sgr-id-prefix">
                          <span>ID Prefix</span>
                        </label>
                        <input
                          id="sgr-id-prefix"
                          type="text"
                          value={idPrefix}
                          onChange={(e) => setIdPrefix(e.target.value)}
                          placeholder="CERT-2026-"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="sgr-field">
                      <label className="sgr-labelrow" htmlFor="sgr-date-format">
                        <span>Date Format</span>
                      </label>
                      <SgrSelect
                        id="sgr-date-format"
                        value={dateFormat}
                        options={DATE_FORMAT_OPTIONS}
                        onChange={setDateFormat}
                        ariaLabel="Date format"
                      />
                    </div>
                  )}

                  {dateFormat === 'custom' ? (
                    <div className="sgr-field">
                      <label className="sgr-labelrow" htmlFor="sgr-custom-date-text">
                        <span>Custom Date &amp; Time String</span>
                      </label>
                      <input
                        id="sgr-custom-date-text"
                        type="text"
                        value={customDateText}
                        onChange={(e) => setCustomDateText(e.target.value)}
                        placeholder="e.g. Dec 9, 2026 · 02:30 PM IST"
                      />
                    </div>
                  ) : (
                    <>
                      <div className="sgr-field">
                        <div className="sgr-labelrow">
                          <label htmlFor="sgr-cert-date">
                            <span>Issue Date</span>
                          </label>
                          <label className="sgr-switch" style={{ gap: 8 }}>
                            <small>Add Time</small>
                            <input
                              type="checkbox"
                              checked={includeTime}
                              onChange={(e) => setIncludeTime(e.target.checked)}
                            />
                            <i />
                          </label>
                        </div>
                        <SgrDatePicker
                          id="sgr-cert-date"
                          value={defaultDate}
                          onChange={setDefaultDate}
                          ariaLabel="Issue date"
                        />
                      </div>
                      {includeTime && (
                        <div className="sgr-field-row" style={{ marginTop: 10 }}>
                          <div className="sgr-field" style={{ marginTop: 0 }}>
                            <label className="sgr-labelrow" htmlFor="sgr-cert-time">
                              <span>Issue Time</span>
                            </label>
                            <SgrTimePicker
                              id="sgr-cert-time"
                              value={defaultTime}
                              onChange={setDefaultTime}
                            />
                          </div>
                          <div className="sgr-field" style={{ marginTop: 0 }}>
                            <label className="sgr-labelrow" htmlFor="sgr-cert-tz">
                              <span>Timezone</span>
                            </label>
                            <input
                              id="sgr-cert-tz"
                              type="text"
                              value={timezoneLabel}
                              onChange={(e) => setTimezoneLabel(e.target.value)}
                              placeholder="IST / UTC"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <div className="sgr-field">
                    <div className="sgr-labelrow">
                      <label htmlFor="sgr-roster">
                        <span>Recipients ({records.length})</span>
                      </label>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          className="sgr-pill-btn"
                          title="Insert a sample CSV roster with {track} and {hours} tokens"
                          onClick={() => {
                            setRosterInput(CERT_SAMPLE_CSV_ROSTER);
                            setDefaultSubtitle('COMPLETION · {track} ({hours})');
                            setRecipientIndex(0);
                            setActionIssue(null);
                          }}
                        >
                          Sample CSV
                        </button>
                        <label className="sgr-pill-btn cursor-pointer inline-flex items-center">
                          <span>+ Import CSV</span>
                          <input
                            type="file"
                            className="sgr-sr-only"
                            accept=".csv,.tsv,.txt,text/csv,text/plain"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleCsvFileImport(f);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <textarea
                      id="sgr-roster"
                      value={rosterInput}
                      onChange={(e) => {
                        setRosterInput(e.target.value);
                        setRecipientIndex(0);
                        setActionIssue(null);
                      }}
                      placeholder={'One name per line, or CSV:\nname,track,hours,date,id'}
                      spellCheck={false}
                    />
                    {diagnostics.columns && diagnostics.columns.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="sgr-file-sub">Tokens:</span>
                        {diagnostics.columns.slice(0, 6).map((col) => (
                          <button
                            key={col}
                            type="button"
                            className="sgr-pill-btn"
                            title={`Append {${col}} token to Citation`}
                            onClick={() =>
                              setDefaultSubtitle((prev) =>
                                prev.includes(`{${col}}`) ? prev : `${prev.trim()} · {${col}}`
                              )
                            }
                          >
                            {`{${col}}`}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                      <span className="sgr-file-sub">
                        {diagnostics.duplicateNames > 0
                          ? `${diagnostics.duplicateNames} duplicate name${diagnostics.duplicateNames > 1 ? 's' : ''}`
                          : 'Unique names verified'}
                        {renderOverflow.length > 0 ? ' · Text scaled/clipped' : ''}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {diagnostics.duplicateNames > 0 && (
                          <button
                            type="button"
                            className="sgr-pill-btn"
                            title="Remove duplicate recipient names while keeping first occurrence"
                            onClick={() => {
                              const next = deduplicateRosterInput(rosterInput);
                              setRosterInput(next.text);
                              setRecipientIndex(0);
                              setActionIssue(null);
                            }}
                          >
                            Clean dupes
                          </button>
                        )}
                        {folderExportSupported && (
                          <button
                            type="button"
                            className="sgr-pill-btn"
                            disabled={Boolean(batchProgress?.active) || records.length === 0}
                            onClick={() => void handleBatchDownload(true)}
                          >
                            Save folder
                          </button>
                        )}
                        {records.length > 0 && (
                          <>
                            <button
                              type="button"
                              className="sgr-pill-btn"
                              title={`Jump to longest name (${diagnostics.longestNameLength} chars)`}
                              onClick={() => setRecipientIndex(diagnostics.longestNameIndex)}
                            >
                              Longest name
                            </button>
                            <button
                              type="button"
                              className="sgr-pill-btn"
                              title="Download recipient manifest CSV ledger (names, dates, IDs & URLs)"
                              onClick={() => {
                                const csv = buildManifestCsv(records);
                                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
                                triggerBlobDownload(
                                  blob,
                                  `${safeFileSlug(idPrefix || presetId, 'certart')}-manifest.csv`
                                );
                              }}
                            >
                              Export CSV
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
            </SgrStudioSection>
          </aside>

          {/* Right Stage: Live Preview, Recipient Stepper & Export Actions */}
          <section className="sgr-stage">
            <div className="sgr-stagehead">
              <strong>Preview</strong>
              <div className="sgr-stagehead-right">
                <SgrStatusBadge status={status} />
                <SgrRecipientStepper
                  index={safeIndex}
                  total={records.length}
                  name={currentRecord.name}
                  onPrev={() =>
                    setRecipientIndex(
                      (idx) => (idx - 1 + records.length) % Math.max(1, records.length)
                    )
                  }
                  onNext={() =>
                    setRecipientIndex((idx) => (idx + 1) % Math.max(1, records.length))
                  }
                />
              </div>
            </div>

            <div className="sgr-canvaswrap">
              <canvas
                ref={canvasRef}
                tabIndex={0}
                className={`sgr-cert-canvas${draggingUi ? ' dragging' : ''}`}
                aria-label="Live interactive certificate preview. Drag layers or use arrow keys to nudge selected layer."
                title="Drag fields to position · Arrow keys nudge selected layer · [ / ] step recipient"
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                onKeyDown={handleCanvasKeyDown}
              />
            </div>

            {batchProgress?.active && (
              <div className="px-6 pb-2 flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between text-[11px] font-mono uppercase tracking-[0.06em] mb-1 text-[var(--sgr-muted)]">
                    <span>
                      Rendering {batchProgress.done} / {batchProgress.total} · {batchProgress.label}
                    </span>
                    <span>
                      {Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%
                    </span>
                  </div>
                  <div className="sgr-progress-bar">
                    <i
                      style={{
                        width: `${(batchProgress.done / Math.max(1, batchProgress.total)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="sgr-pill-btn"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="sgr-actions">
              <div className="sgr-export-size">
                <SgrSegmentedControl
                  options={FORMAT_OPTIONS}
                  value={exportFormat}
                  onChange={setExportFormat}
                  ariaLabel="Export file format"
                  className="sgr-segmented sgr-segmented-sm sgr-format-segmented"
                />
                <SgrSegmentedControl
                  options={SCALE_OPTIONS}
                  value={exportScale}
                  onChange={setExportScale}
                  ariaLabel="Export resolution scale"
                />
                <span className="sgr-value sgr-png-size">
                  {canvasDims.width}×{canvasDims.height}px
                </span>
              </div>

              <div className="sgr-buttons">
                <button
                  type="button"
                  className="sgr-btn"
                  disabled={Boolean(batchProgress?.active)}
                  onClick={() => void handleSingleDownload()}
                >
                  <i className="sgr-i sgr-i-download" aria-hidden="true" />
                  <span>Single</span>
                </button>
                <button
                  type="button"
                  className="sgr-btn sgr-primary"
                  disabled={Boolean(batchProgress?.active) || records.length === 0}
                  onClick={() => void handleBatchDownload(false)}
                >
                  <i className="sgr-i sgr-i-download" aria-hidden="true" />
                  <span>
                    {exportFormat === 'pdf'
                      ? `PDF (${records.length})`
                      : `ZIP (${records.length})`}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
