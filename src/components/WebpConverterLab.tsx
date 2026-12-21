import React, { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Archive,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import {
  formatFileBytes,
  loadImageElementFromFile,
  renderCanvasToBlob,
  replaceFileExtension,
  slugifyFilename,
  triggerBlobDownload,
} from "../utils/imageTools";

interface WebpItem {
  id: string;
  file: File;
  previewUrl: string;
  originalSize: number;
  outputName: string;
  outputBlob: Blob | null;
  outputSize: number;
  width: number;
  height: number;
  status: "processing" | "done" | "error";
  error?: string;
}

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
]);

export const WebpConverterLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [quality, setQuality] = useState<number>(0.82);
  const [seoFilename, setSeoFilename] = useState<boolean>(true);
  const [items, setItems] = useState<WebpItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const convertItem = useCallback(
    async (item: WebpItem, q: number, useSeoName: boolean): Promise<WebpItem> => {
      try {
        const { img, objectUrl } = await loadImageElementFromFile(item.file);
        try {
          const { blob, width, height } = await renderCanvasToBlob(
            img,
            "image/webp",
            q
          );
          const outputName = useSeoName
            ? slugifyFilename(item.file.name, "webp")
            : replaceFileExtension(item.file.name, "webp");
          return {
            ...item,
            outputName,
            outputBlob: blob,
            outputSize: blob.size,
            width,
            height,
            status: "done",
            error: undefined,
          };
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      } catch (err) {
        return {
          ...item,
          status: "error",
          error: err instanceof Error ? err.message : "Conversion failed",
        };
      }
    },
    []
  );

  const enqueueFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setNotice(null);
      const validFiles = Array.from(fileList).filter(
        (f) => ACCEPTED_TYPES.has(f.type) || /\.(jpe?g|png|gif)$/i.test(f.name)
      );
      if (validFiles.length === 0) {
        setNotice(
          tr(
            "Pilih gambar JPG, JPEG, PNG, atau GIF statis.",
            "Please select JPG, JPEG, PNG, or static GIF files."
          )
        );
        return;
      }

      const newItems: WebpItem[] = validFiles.map((file, idx) => {
        const url = URL.createObjectURL(file);
        previewUrlsRef.current.push(url);
        return {
          id: `${Date.now()}-${idx}-${file.name}`,
          file,
          previewUrl: url,
          originalSize: file.size,
          outputName: seoFilename
            ? slugifyFilename(file.name, "webp")
            : replaceFileExtension(file.name, "webp"),
          outputBlob: null,
          outputSize: 0,
          width: 0,
          height: 0,
          status: "processing",
        };
      });

      setItems((prev) => [...prev, ...newItems]);

      for (const item of newItems) {
        const done = await convertItem(item, quality, seoFilename);
        setItems((prev) => prev.map((x) => (x.id === done.id ? done : x)));
      }
    },
    [quality, seoFilename, convertItem, tr]
  );

  const handleReconvertAll = async () => {
    if (items.length === 0) return;
    setItems((prev) => prev.map((x) => ({ ...x, status: "processing" })));
    for (const item of items) {
      const done = await convertItem(item, quality, seoFilename);
      setItems((prev) => prev.map((x) => (x.id === done.id ? done : x)));
    }
  };

  const handleDownloadZip = async () => {
    const doneItems = items.filter((i) => i.status === "done" && i.outputBlob);
    if (doneItems.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      const usedNames = new Map<string, number>();
      for (const item of doneItems) {
        let name = item.outputName;
        const count = usedNames.get(name) || 0;
        if (count > 0) {
          const dot = name.lastIndexOf(".");
          name =
            dot > 0
              ? `${name.slice(0, dot)}-${count}${name.slice(dot)}`
              : `${name}-${count}`;
        }
        usedNames.set(item.outputName, count + 1);
        zip.file(name, item.outputBlob!);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, "webp-converted.zip");
    } finally {
      setIsZipping(false);
    }
  };

  const doneItems = items.filter((i) => i.status === "done" && i.outputBlob);
  const totalBefore = doneItems.reduce((sum, i) => sum + i.originalSize, 0);
  const totalAfter = doneItems.reduce((sum, i) => sum + i.outputSize, 0);
  const totalSavedKb = Math.round((totalBefore - totalAfter) / 1024);
  const totalSavedPct =
    totalBefore > 0 ? Math.round(((totalBefore - totalAfter) / totalBefore) * 100) : 0;

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a web performance engineer specializing in Core Web Vitals (LCP). Review my bulk WebP conversion summary below.

Quality setting: ${quality.toFixed(2)}
SEO-friendly filenames: ${seoFilename ? "Enabled" : "Disabled"}
Files converted: ${doneItems.length}
Size change: ${formatFileBytes(totalBefore)} -> ${formatFileBytes(totalAfter)} (${totalSavedKb} KB saved, ${totalSavedPct}%)

Please provide:
1. Best caching header settings (Cache-Control) for serving WebP assets on Cloudflare/WordPress.
2. Fallback or modern <picture> markup advice.
3. Tips to improve Google Discover thumbnail CTR alongside faster LCP.`;
    }
    return `Bertindaklah sebagai engineer performa web spesialis Core Web Vitals (LCP). Tinjau hasil konversi WebP massal saya di bawah.

Kualitas WebP: ${quality.toFixed(2)}
Nama file SEO-friendly: ${seoFilename ? "Aktif" : "Nonaktif"}
Jumlah file dikonversi: ${doneItems.length}
Perubahan ukuran: ${formatFileBytes(totalBefore)} -> ${formatFileBytes(totalAfter)} (hemat ${totalSavedKb} KB / ${totalSavedPct}%)

Mohon berikan:
1. Pengaturan header cache (Cache-Control) ideal untuk gambar WebP di Cloudflare/WordPress.
2. Contoh penggunaan tag <picture> yang bersih.
3. Tips meningkatkan CTR thumbnail Google Discover selain mempercepat LCP.`;
  }, [quality, seoFilename, doneItems.length, totalBefore, totalAfter, totalSavedKb, totalSavedPct, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr(
              "Konverter JPG/PNG ke WebP Massal",
              "Bulk WebP Image Converter"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Ubah banyak gambar JPG, PNG, atau GIF statis ke format modern WebP untuk mempercepat LCP dan skor Core Web Vitals.",
              "Batch convert JPG, PNG, or static GIF files into modern WebP format locally to speed up LCP and Core Web Vitals."
            )}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md self-start sm:self-auto shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          {tr("100% Privat – Diproses lokal di browser", "100% Private – Runs locally in browser")}
        </span>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
          {notice}
        </div>
      )}

      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 max-w-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>{tr("Kualitas WebP", "WebP Quality")}</span>
              <span className="font-mono text-emerald-700">{quality.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-emerald-700"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={seoFilename}
              onChange={(e) => setSeoFilename(e.target.checked)}
              className="rounded accent-emerald-700"
            />
            <span>
              {tr(
                "Ubah spasi jadi tanda hubung (-) & huruf kecil semua (SEO-friendly filename)",
                "Convert spaces to hyphens (-) & lowercase filenames (SEO-friendly)"
              )}
            </span>
          </label>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) void enqueueFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
            isDragging
              ? "border-emerald-600 bg-emerald-50"
              : "border-slate-300 bg-slate-50 hover:border-emerald-500 hover:bg-emerald-50/30"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/gif"
            onChange={(e) => {
              if (e.target.files?.length) void enqueueFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            {tr(
              "Seret & lepas file JPG/PNG/GIF statis di sini, atau klik untuk memilih",
              "Drag & drop JPG/PNG/static GIF files here, or click to browse"
            )}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tr(
              "Catatan: GIF animasi akan dikonversi menjadi WebP frame pertama.",
              "Note: Animated GIFs are converted using the first frame."
            )}
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-slate-700">
              {tr("Total penghematan keseluruhan:", "Total savings:")}{" "}
              <strong className="font-mono text-emerald-700">
                {totalSavedKb >= 0 ? `${totalSavedKb} KB` : `${totalSavedKb} KB`} ({totalSavedPct >= 0 ? `-${totalSavedPct}%` : `+${Math.abs(totalSavedPct)}%`})
              </strong>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleReconvertAll()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{tr("Konversi Ulang", "Re-convert")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
                  previewUrlsRef.current = [];
                  setItems([]);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr("Bersihkan", "Clear")}</span>
              </button>
              <button
                type="button"
                disabled={doneItems.length === 0 || isZipping}
                onClick={() => void handleDownloadZip()}
                className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                {isZipping ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
                <span>Download All (.ZIP)</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {items.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-3 w-16">{tr("Foto", "Thumb")}</th>
                  <th className="py-2.5 px-3">{tr("Nama File WebP", "Output WebP Name")}</th>
                  <th className="py-2.5 px-3 w-28">{tr("Sebelum", "Before")}</th>
                  <th className="py-2.5 px-3 w-28">{tr("Sesudah", "After (WebP)")}</th>
                  <th className="py-2.5 px-3 w-24">{tr("Selisih", "Delta")}</th>
                  <th className="py-2.5 px-3 w-36 text-right">{tr("Unduh", "Download")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const pct =
                    item.status === "done" && item.originalSize > 0
                      ? Math.round(
                          ((item.originalSize - item.outputSize) / item.originalSize) * 100
                        )
                      : 0;
                  return (
                    <tr key={item.id}>
                      <td className="py-2 px-3">
                        <img
                          src={item.previewUrl}
                          alt={item.outputName}
                          className="w-11 h-11 object-cover rounded border border-slate-200 bg-slate-100"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-mono font-semibold text-slate-900 break-all">
                          {item.outputName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {item.file.name}
                        </div>
                        {item.status === "error" && (
                          <div className="text-[10px] text-rose-600">{item.error}</div>
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                        {formatFileBytes(item.originalSize)}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {item.status === "processing" ? (
                          <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                        ) : item.status === "done" ? (
                          formatFileBytes(item.outputSize)
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono font-bold whitespace-nowrap">
                        {item.status === "done" ? (
                          <span className={pct >= 0 ? "text-emerald-700" : "text-amber-700"}>
                            {pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        {item.status === "done" && item.outputBlob && (
                          <button
                            type="button"
                            onClick={() =>
                              triggerBlobDownload(item.outputBlob!, item.outputName)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>WebP</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("Bulk WebP Converter", "Bulk WebP Converter")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
