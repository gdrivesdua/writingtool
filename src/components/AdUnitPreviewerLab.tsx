import React, { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";

interface AdUnitPreset {
  id: string;
  label: string;
  width: number;
  height: number;
  category: "display" | "mobile" | "skyscraper";
  bestForId: string;
  bestForEn: string;
  noteId: string;
  noteEn: string;
}

const IAB_AD_UNITS: AdUnitPreset[] = [
  {
    id: "300x250",
    label: "Medium Rectangle",
    width: 300,
    height: 250,
    category: "display",
    bestForId: "In-article & sidebar (Desktop/Mobile)",
    bestForEn: "In-article & sidebar (Desktop/Mobile)",
    noteId: "Ukuran dengan fill-rate & CPM paling stabil di hampir semua viewport.",
    noteEn: "Highest fill-rate & most reliable CPM unit across nearly all viewports.",
  },
  {
    id: "336x280",
    label: "Large Rectangle",
    width: 336,
    height: 280,
    category: "display",
    bestForId: "Di dalam konten artikel",
    bestForEn: "Embedded inside article body",
    noteId: "Waspadai overflow horizontal pada HP <= 360px bila padding konten >= 16px.",
    noteEn: "Watch for horizontal overflow on <= 360px phones if side padding is >= 16px.",
  },
  {
    id: "728x90",
    label: "Leaderboard",
    width: 728,
    height: 90,
    category: "display",
    bestForId: "Header & di atas konten (Tablet/Desktop)",
    bestForEn: "Header & above-the-fold (Tablet/Desktop)",
    noteId: "Standar desktop klasik; tidak muat pada layar ponsel potret.",
    noteEn: "Classic desktop unit; does not fit portrait mobile screens.",
  },
  {
    id: "970x90",
    label: "Super Leaderboard",
    width: 970,
    height: 90,
    category: "display",
    bestForId: "Header desktop lebar",
    bestForEn: "Wide desktop header slot",
    noteId: "Ideal untuk layar >= 1024px dengan kontainer lebar.",
    noteEn: "Ideal for >= 1024px screens with wide content containers.",
  },
  {
    id: "970x250",
    label: "Billboard",
    width: 970,
    height: 250,
    category: "display",
    bestForId: "Hero desktop premium",
    bestForEn: "Premium desktop hero placement",
    noteId: "Tinggi 250px berisiko mendorong konten ke bawah fold jika tanpa batas.",
    noteEn: "250px height can push content below the fold on short laptop viewports.",
  },
  {
    id: "300x600",
    label: "Half Page",
    width: 300,
    height: 600,
    category: "skyscraper",
    bestForId: "Sticky sidebar desktop",
    bestForEn: "Sticky desktop sidebar",
    noteId: "Viewability tinggi saat dipasang sticky di sebelah artikel panjang.",
    noteEn: "Strong viewability when placed sticky beside long-form articles.",
  },
  {
    id: "160x600",
    label: "Wide Skyscraper",
    width: 160,
    height: 600,
    category: "skyscraper",
    bestForId: "Sidebar sempit desktop",
    bestForEn: "Narrow desktop rail/sidebar",
    noteId: "Cocok untuk tata letak desktop 3 kolom.",
    noteEn: "Useful for compact 3-column desktop layouts.",
  },
  {
    id: "320x50",
    label: "Mobile Banner",
    width: 320,
    height: 50,
    category: "mobile",
    bestForId: "Sticky anchor bawah mobile",
    bestForEn: "Mobile sticky bottom anchor",
    noteId: "Aman di semua smartphone >= 320px dengan gangguan minimal.",
    noteEn: "Fits all >= 320px smartphones with minimal viewport disruption.",
  },
  {
    id: "320x100",
    label: "Large Mobile Banner",
    width: 320,
    height: 100,
    category: "mobile",
    bestForId: "Above-the-fold mobile",
    bestForEn: "Mobile above-the-fold slot",
    noteId: "CTR umumnya lebih tinggi dibanding 320×50, tetap cek CLS.",
    noteEn: "Often higher CTR than 320×50; always reserve min-height to prevent CLS.",
  },
  {
    id: "250x250",
    label: "Square",
    width: 250,
    height: 250,
    category: "display",
    bestForId: "Sidebar kompak / widget grid",
    bestForEn: "Compact sidebar / widget grid",
    noteId: "Inventaris iklan lebih sedikit dibanding 300×250.",
    noteEn: "Smaller advertiser demand pool compared to 300×250.",
  },
];

const VIEWPORTS: Array<{
  id: string;
  label: string;
  width: number;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "m360", label: "Mobile 360", width: 360, icon: Smartphone },
  { id: "m414", label: "Mobile 414", width: 414, icon: Smartphone },
  { id: "t768", label: "Tablet 768", width: 768, icon: Tablet },
  { id: "l1024", label: "Laptop 1024", width: 1024, icon: Laptop },
  { id: "d1280", label: "Desktop 1280", width: 1280, icon: Monitor },
];

type PlacementContext = "in-article" | "above-fold" | "sidebar" | "sticky-mobile";

export const AdUnitPreviewerLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [viewportWidth, setViewportWidth] = useState<number>(360);
  const [sidePadding, setSidePadding] = useState<number>(16);
  const [selectedId, setSelectedId] = useState<string>("300x250");
  const [useCustom, setUseCustom] = useState(false);
  const [customWidth, setCustomWidth] = useState<number>(300);
  const [customHeight, setCustomHeight] = useState<number>(250);
  const [placement, setPlacement] = useState<PlacementContext>("in-article");
  const [copiedCss, setCopiedCss] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const activeUnit = useMemo(() => {
    if (useCustom) {
      const w = Math.max(50, Math.min(1600, Math.round(customWidth || 300)));
      const h = Math.max(50, Math.min(1200, Math.round(customHeight || 250)));
      return {
        id: "custom",
        label: tr("Ukuran Kustom", "Custom Unit"),
        width: w,
        height: h,
        noteId: "Pastikan ukuran kustom kompatibel dengan responsif AdSense atau Google Ad Manager.",
        noteEn: "Ensure custom dimensions match your responsive AdSense or Ad Manager slot.",
      };
    }
    return IAB_AD_UNITS.find((u) => u.id === selectedId) || IAB_AD_UNITS[0];
  }, [useCustom, customWidth, customHeight, selectedId, tr]);

  const usableWidth = Math.max(200, viewportWidth - sidePadding * 2);
  const isOverflowing = activeUnit.width > usableWidth;
  const overflowPx = Math.max(0, activeUnit.width - usableWidth);

  // Scale preview frame to fit gracefully inside desktop cards (~720px max visual box)
  const MAX_STAGE_WIDTH = 700;
  const scale = viewportWidth > MAX_STAGE_WIDTH ? MAX_STAGE_WIDTH / viewportWidth : 1;
  const scaledViewportW = Math.round(viewportWidth * scale);
  const scaledPadding = Math.round(sidePadding * scale);
  const scaledAdW = Math.round(activeUnit.width * scale);
  const scaledAdH = Math.round(activeUnit.height * scale);

  const clsCssSnippet = useMemo(() => {
    return `.ad-slot-${activeUnit.width}x${activeUnit.height} {
  display: block;
  width: 100%;
  max-width: ${activeUnit.width}px;
  min-height: ${activeUnit.height}px;
  margin: 1.5rem auto;
  overflow: hidden;
  text-align: center;
}

/* Optional: reserve tighter mobile slot to protect Core Web Vitals (CLS) */
@media (max-width: 767px) {
  .ad-slot-${activeUnit.width}x${activeUnit.height} {
    min-height: ${activeUnit.width > 360 ? 100 : activeUnit.height}px;
  }
}`;
  }, [activeUnit.width, activeUnit.height]);

  const handleCopyCss = async () => {
    setNotice(null);
    try {
      await navigator.clipboard.writeText(clsCssSnippet);
      setCopiedCss(true);
      window.setTimeout(() => setCopiedCss(false), 1800);
    } catch {
      setNotice(
        tr(
          "Gagal menyalin otomatis. Blok CSS lalu tekan Ctrl+C.",
          "Could not copy automatically. Select the CSS and press Ctrl+C."
        )
      );
    }
  };

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a Core Web Vitals & AdSense monetization architect. Review this planned ad slot configuration and advise on layout stability (CLS), viewability, and Better Ads compliance.

Slot size: ${activeUnit.width}x${activeUnit.height} (${activeUnit.label})
Simulated viewport: ${viewportWidth}px wide (side padding: ${sidePadding}px each -> ${usableWidth}px usable)
Placement context: ${placement}
Horizontal fit: ${isOverflowing ? `OVERFLOWS by ${overflowPx}px` : "Fits cleanly"}

Please provide:
1. Recommended responsive breakpoint pairing (desktop slot -> mobile slot fallback).
2. Exact CLS-safe CSS placeholder strategy (avoiding layout jumps when AdSense loads lazily).
3. UX check against Coalition for Better Ads guidelines.`;
    }
    return `Bertindaklah sebagai arsitek Core Web Vitals & monetisasi AdSense. Tinjau rencana slot iklan berikut terkait stabilitas tata letak (CLS), viewability, dan standar Better Ads.

Ukuran slot: ${activeUnit.width}x${activeUnit.height} (${activeUnit.label})
Simulasi viewport: lebar ${viewportWidth}px (padding sisi: ${sidePadding}px x 2 -> area aman ${usableWidth}px)
Konteks penempatan: ${placement}
Status lebar: ${isOverflowing ? `OVERFLOW sebesar ${overflowPx}px` : "Muat rapi tanpa overflow"}

Mohon berikan:
1. Pasangan breakpoint responsif ideal (slot desktop -> fallback mobile).
2. Strategi CSS placeholder anti-CLS saat AdSense dimuat lambat.
3. Cek UX agar tidak melanggar standar Coalition for Better Ads.`;
  }, [activeUnit, viewportWidth, sidePadding, usableWidth, placement, isOverflowing, overflowPx, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
          {tr(
            "Pratinjau Ukuran & Responsivitas Unit Iklan IAB",
            "Ad Unit Size & Responsive Previewer"
          )}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {tr(
            "Uji kotak placeholder unit iklan standar IAB (300×250, 728×90, 320×100, dll.) pada berbagai lebar viewport lengkap dengan deteksi overflow & snippet CSS anti-CLS.",
            "Preview standard IAB ad unit dimensions (300×250, 728×90, 320×100, etc.) across viewport widths with instant overflow warnings and CLS-safe CSS."
          )}
        </p>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      {/* Controls */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {VIEWPORTS.map((vp) => {
              const Icon = vp.icon;
              const active = viewportWidth === vp.width;
              return (
                <button
                  key={vp.id}
                  type="button"
                  onClick={() => setViewportWidth(vp.width)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{vp.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-700">
              <span className="font-semibold">{tr("Lebar:", "Width:")}</span>
              <input
                type="range"
                min={320}
                max={1440}
                step={4}
                value={viewportWidth}
                onChange={(e) => setViewportWidth(Number(e.target.value))}
                className="w-28 accent-emerald-700"
              />
              <span className="font-mono font-semibold w-12 text-right">
                {viewportWidth}px
              </span>
            </label>
            <label className="flex items-center gap-1.5 text-slate-700">
              <span>{tr("Padding:", "Pad:")}</span>
              <input
                type="number"
                min={0}
                max={64}
                value={sidePadding}
                onChange={(e) =>
                  setSidePadding(Math.max(0, Math.min(64, Number(e.target.value) || 0)))
                }
                className="w-14 px-1.5 py-1 text-xs font-mono border border-slate-200 rounded bg-slate-50"
              />
            </label>
          </div>
        </div>

        {/* Unit picker */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {tr("Pilih Ukuran IAB Standar", "Select Standard IAB Unit")}
            </span>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={useCustom}
                onChange={(e) => setUseCustom(e.target.checked)}
                className="rounded accent-emerald-700"
              />
              <span>{tr("Ukuran kustom", "Custom size")}</span>
            </label>
          </div>

          {useCustom ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5">
                <span className="font-medium text-slate-700">{tr("Lebar (px):", "Width (px):")}</span>
                <input
                  type="number"
                  min={50}
                  max={1600}
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                  className="w-24 px-2.5 py-1.5 font-mono bg-slate-50 border border-slate-200 rounded-md"
                />
              </label>
              <span className="text-slate-400">×</span>
              <label className="flex items-center gap-1.5">
                <span className="font-medium text-slate-700">{tr("Tinggi (px):", "Height (px):")}</span>
                <input
                  type="number"
                  min={50}
                  max={1200}
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                  className="w-24 px-2.5 py-1.5 font-mono bg-slate-50 border border-slate-200 rounded-md"
                />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {IAB_AD_UNITS.map((unit) => {
                const fits = unit.width <= usableWidth;
                const active = selectedId === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    onClick={() => setSelectedId(unit.id)}
                    className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? "bg-emerald-50 border-emerald-600 text-emerald-950"
                        : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono font-bold text-xs">
                        {unit.width}×{unit.height}
                      </span>
                      {fits ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate mt-0.5">
                      {unit.label}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Live Preview Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr("Simulasi Viewport", "Viewport Preview")}
              </span>
              <span className="text-[11px] font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                {viewportWidth}px {scale < 1 ? `(${Math.round(scale * 100)}% zoom)` : "(100%)"}
              </span>
            </div>
            <div className="inline-flex p-0.5 bg-slate-100 rounded-md text-[11px]">
              {(
                [
                  { id: "in-article", label: tr("Dalam Artikel", "In-Article") },
                  { id: "above-fold", label: "Header" },
                  { id: "sidebar", label: "Sidebar" },
                  { id: "sticky-mobile", label: "Sticky" },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlacement(p.id)}
                  className={`px-2 py-1 rounded font-medium cursor-pointer ${
                    placement === p.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {isOverflowing ? (
            <div className="flex items-center gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>
                {tr(
                  `Overflow horizontal! Unit ${activeUnit.width}px melebihi area aman konten ${usableWidth}px sebesar ${overflowPx}px.`,
                  `Horizontal overflow! The ${activeUnit.width}px unit exceeds the ${usableWidth}px usable width by ${overflowPx}px.`
                )}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>
                {tr(
                  `Muat rapi! Tersisa ruang ${usableWidth - activeUnit.width}px di dalam area konten ${usableWidth}px.`,
                  `Fits cleanly! ${usableWidth - activeUnit.width}px headroom inside the ${usableWidth}px usable area.`
                )}
              </span>
            </div>
          )}

          <div className="overflow-x-auto bg-slate-100 rounded-xl border border-slate-200 p-4 flex justify-center">
            <div
              className="bg-white border-2 border-slate-300 rounded-lg shadow-xs overflow-hidden transition-all"
              style={{ width: `${scaledViewportW}px`, minHeight: "300px" }}
            >
              {/* Mock browser top bar */}
              <div className="bg-slate-800 px-3 py-1.5 flex items-center justify-between text-[10px] text-slate-300 font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <span>{viewportWidth}px × auto</span>
              </div>

              <div
                className="space-y-3 py-4 relative"
                style={{
                  paddingLeft: `${scaledPadding}px`,
                  paddingRight: `${scaledPadding}px`,
                }}
              >
                {placement !== "above-fold" && (
                  <div className="space-y-2">
                    <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                    <div className="h-2 bg-slate-100 rounded w-full" />
                    <div className="h-2 bg-slate-100 rounded w-5/6" />
                  </div>
                )}

                <div className="flex justify-center">
                  <div
                    className={`rounded border-2 border-dashed flex flex-col items-center justify-center text-center shrink-0 transition-all ${
                      isOverflowing
                        ? "bg-rose-50 border-rose-500 text-rose-800"
                        : "bg-emerald-50 border-emerald-600 text-emerald-900"
                    }`}
                    style={{
                      width: `${scaledAdW}px`,
                      height: `${Math.min(scaledAdH, 420)}px`,
                    }}
                  >
                    <span className="font-mono font-bold text-xs sm:text-sm">
                      {activeUnit.width} × {activeUnit.height}
                    </span>
                    <span className="text-[10px] opacity-80 px-1 truncate max-w-full">
                      {activeUnit.label}
                    </span>
                  </div>
                </div>

                {placement !== "sticky-mobile" && (
                  <div className="space-y-2">
                    <div className="h-2 bg-slate-100 rounded w-full" />
                    <div className="h-2 bg-slate-100 rounded w-11/12" />
                    <div className="h-2 bg-slate-100 rounded w-4/5" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Info & CLS CSS */}
        <section className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              {tr("Ringkasan Unit", "Unit Details")}
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">{tr("Dimensi", "Size")}</div>
                <div className="font-mono font-bold text-slate-900">
                  {activeUnit.width}×{activeUnit.height}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">{tr("Area Aman", "Usable")}</div>
                <div className="font-mono font-bold text-slate-900">
                  {usableWidth}px
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn ? activeUnit.noteEn : activeUnit.noteId}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                {tr("CSS Anti-CLS", "CLS-Safe CSS")}
              </h2>
              <button
                type="button"
                onClick={() => void handleCopyCss()}
                className="btn-cta-accent inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
              >
                {copiedCss ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{tr("Tersalin!", "Copied!")}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{tr("Salin CSS", "Copy CSS")}</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-lg bg-slate-900 text-emerald-300 p-3 text-[11px] font-mono overflow-x-auto leading-relaxed">
              {clsCssSnippet}
            </pre>
          </div>
        </section>
      </div>

      {/* Compatibility Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          {tr(
            "Matriks Kompatibilitas Ukuran IAB per Perangkat",
            "IAB Size Compatibility Matrix Across Viewports"
          )}
        </h2>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 px-3">{tr("Unit", "Unit")}</th>
                <th className="py-2 px-3">{tr("Rekomendasi", "Best For")}</th>
                <th className="py-2 px-2 text-center">360px</th>
                <th className="py-2 px-2 text-center">414px</th>
                <th className="py-2 px-2 text-center">768px</th>
                <th className="py-2 px-2 text-center">1024px</th>
                <th className="py-2 px-2 text-center">1280px</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {IAB_AD_UNITS.map((unit) => (
                <tr key={unit.id} className="hover:bg-slate-50">
                  <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {unit.width}×{unit.height}
                    <span className="font-sans font-normal text-slate-500 ml-1.5 hidden sm:inline">
                      {unit.label}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-600">
                    {isEn ? unit.bestForEn : unit.bestForId}
                  </td>
                  {[360, 414, 768, 1024, 1280].map((vw) => {
                    const fits = unit.width <= vw - sidePadding * 2;
                    return (
                      <td key={vw} className="py-2 px-2 text-center">
                        <span
                          className={`inline-block w-5 h-5 leading-5 rounded text-[10px] font-bold ${
                            fits
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-500"
                          }`}
                          title={fits ? "Fits" : "Overflow"}
                        >
                          {fits ? "✓" : "×"}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <AiPromptBridgeBox
        toolLabel={tr("Ad Unit Size & Previewer", "Ad Unit Size & Previewer")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
