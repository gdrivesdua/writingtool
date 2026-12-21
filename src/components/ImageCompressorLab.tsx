import React, { useCallback, useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Archive,
  Download,
  ImageDown,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { AiPromptBridgeBox } from "./AiPromptBridgeBox";
import {
  extensionFromMime,
  formatFileBytes,
  loadImageElementFromFile,
  renderCanvasToBlob,
  replaceFileExtension,
  triggerBlobDownload,
} from "../utils/imageTools";

type OutputFormat = "original" | "image/jpeg" | "image/webp";

interface CompressedItem {
  id: string;
  file: File;
  previewUrl: string;
  originalSize: number;
  outputName: string;
  outputMime: string;
  outputBlob: Blob | null;
  outputSize: number;
  width: number;
  height: number;
  status: "pending" | "processing" | "done" | "error";
  error?: string;
}

const ACCEPTED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export const ImageCompressorLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(1200);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("original");
  const [items, setItems] = useState<CompressedItem[]>([]);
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

  const processItem = useCallback(
    async (
      item: CompressedItem,
      qPercent: number,
      mw: number,
      fmt: OutputFormat
    ): Promise<CompressedItem> => {
      try {
        const targetMime =
          fmt === "original"
            ? ACCEPTED_MIME.has(item.file.type)
              ? item.file.type
              : "image/jpeg"
            : fmt;
        const { img, objectUrl } = await loadImageElementFromFile(item.file);
        try {
          const { blob, width, height } = await renderCanvasToBlob(
            img,
            targetMime,
            qPercent / 100,
            mw > 0 ? mw : undefined
          );
          const ext = extensionFromMime(targetMime);
          return {
            ...item,
            outputBlob: blob,
            outputSize: blob.size,
            outputMime: targetMime,
            outputName: replaceFileExtension(item.file.name, ext),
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
          error: err instanceof Error ? err.message : "Failed to process image",
        };
      }
    },
    []
  );

  const enqueueFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setNotice(null);
      const validFiles = Array.from(fileList).filter((f) =>
        ACCEPTED_MIME.has(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name)
      );
      if (validFiles.length === 0) {
        setNotice(
          tr(
            "Pilih file gambar berformat JPG, PNG, atau WebP.",
            "Please select JPG, PNG, or WebP image files."
          )
        );
        return;
      }

      const newItems: CompressedItem[] = validFiles.map((file, idx) => {
        const url = URL.createObjectURL(file);
        previewUrlsRef.current.push(url);
        return {
          id: `${Date.now()}-${idx}-${file.name}`,
          file,
          previewUrl: url,
          originalSize: file.size,
          outputName: file.name,
          outputMime: file.type || "image/jpeg",
          outputBlob: null,
          outputSize: 0,
          width: 0,
          height: 0,
          status: "processing",
        };
      });

      setItems((prev) => [...prev, ...newItems]);

      // Process sequentially to avoid blocking the browser UI thread on large batches
      for (const item of newItems) {
        const done = await processItem(item, quality, maxWidth, outputFormat);
        setItems((prev) => prev.map((x) => (x.id === done.id ? done : x)));
      }
    },
    [quality, maxWidth, outputFormat, processItem, tr]
  );

  const handleRecompressAll = async () => {
    if (items.length === 0) return;
    setItems((prev) => prev.map((x) => ({ ...x, status: "processing" })));
    for (const item of items) {
      const done = await processItem(item, quality, maxWidth, outputFormat);
      setItems((prev) => prev.map((x) => (x.id === done.id ? done : x)));
    }
  };

  const handleDownloadAllZip = async () => {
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
      triggerBlobDownload(zipBlob, "compressed-images.zip");
    } finally {
      setIsZipping(false);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    previewUrlsRef.current = [];
    setItems([]);
    setNotice(null);
  };

  const doneItems = items.filter((i) => i.status === "done" && i.outputBlob);
  const totalOriginal = doneItems.reduce((sum, i) => sum + i.originalSize, 0);
  const totalCompressed = doneItems.reduce((sum, i) => sum + i.outputSize, 0);
  const totalSaved = Math.max(0, totalOriginal - totalCompressed);
  const totalSavedPct =
    totalOriginal > 0 ? Math.round(((totalOriginal - totalCompressed) / totalOriginal) * 100) : 0;

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a Core Web Vitals & image SEO specialist. Review my batch image compression settings below and suggest optimal dimensions, lazy-loading, and alt-text habits.

Batch settings:
- Quality: ${quality}%
- Max width: ${maxWidth}px
- Output format: ${outputFormat}
- Processed images: ${doneItems.length}
- Total size: ${formatFileBytes(totalOriginal)} -> ${formatFileBytes(totalCompressed)} (${totalSavedPct}% saved)

Please provide:
1. Recommended max-width & quality targets for hero images (LCP) vs in-article thumbnails.
2. Responsive srcset/sizes HTML snippet best practice.
3. Concise image SEO checklist (filename, alt text, fetchpriority="high" for hero).`;
    }
    return `Bertindaklah sebagai spesialis Core Web Vitals & SEO gambar. Tinjau hasil kompresi massal gambar saya di bawah dan berikan saran dimensi ideal, lazy-loading, serta alt text.

Pengaturan batch:
- Kualitas: ${quality}%
- Lebar maksimal: ${maxWidth}px
- Format output: ${outputFormat}
- Jumlah gambar diproses: ${doneItems.length}
- Total ukuran: ${formatFileBytes(totalOriginal)} -> ${formatFileBytes(totalCompressed)} (hemat ${totalSavedPct}%)

Mohon berikan:
1. Target max-width & kualitas ideal untuk gambar hero (LCP) dibanding ilustrasi dalam artikel.
2. Contoh praktik terbaik HTML srcset/sizes responsif.
3. Checklist SEO gambar ringkas (nama file, alt text, fetchpriority="high" untuk hero).`;
  }, [quality, maxWidth, outputFormat, doneItems.length, totalOriginal, totalCompressed, totalSavedPct, isEn]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr("Bulk SEO Image Compressor & Resizer", "Bulk SEO Image Compressor & Resizer")}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Kompres dan perkecil dimensi banyak gambar JPG, PNG, atau WebP sekaligus di browser lalu unduh dalam satu file ZIP.",
              "Compress and resize multiple JPG, PNG, or WebP images locally in your browser and download them together as a ZIP."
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

      {/* Settings */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>{tr("Kualitas Kompresi", "Compression Quality")}</span>
              <span className="font-mono text-emerald-700">{quality}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={1}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-emerald-700"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {tr("Lebar Maksimal (px, 0 = asli)", "Max Width (px, 0 = original)")}
            </label>
            <input
              type="number"
              min={0}
              max={6000}
              step={50}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {tr("Format Output", "Output Format")}
            </label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
            >
              <option value="original">{tr("Pertahankan Format Asli", "Keep Original Format")}</option>
              <option value="image/jpeg">JPEG (.jpg)</option>
              <option value="image/webp">WebP (.webp)</option>
            </select>
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              void enqueueFiles(e.dataTransfer.files);
            }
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
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files?.length) void enqueueFiles(e.target.files);
              e.target.value = "";
            }}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            {tr(
              "Seret & lepas gambar di sini, atau klik untuk memilih file",
              "Drag & drop images here, or click to select files"
            )}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tr(
              "Mendukung JPG, PNG, WebP • Rasio aspek terjaga otomatis tanpa memperbesar gambar kecil",
              "Supports JPG, PNG, WebP • Preserves aspect ratio and never upscales smaller images"
            )}
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="text-xs text-slate-600">
              {tr("Total dihemat:", "Total saved:")}{" "}
              <strong className="text-emerald-700 font-mono">
                {formatFileBytes(totalSaved)} ({totalSavedPct >= 0 ? `-${totalSavedPct}%` : `+${Math.abs(totalSavedPct)}%`})
              </strong>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleRecompressAll()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <ImageDown className="w-3.5 h-3.5" />
                <span>{tr("Terapkan Ulang Pengaturan", "Re-apply Settings")}</span>
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr("Kosongkan", "Clear All")}</span>
              </button>
              <button
                type="button"
                disabled={doneItems.length === 0 || isZipping}
                onClick={() => void handleDownloadAllZip()}
                className="btn-cta-accent inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                {isZipping ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Archive className="w-3.5 h-3.5" />
                )}
                <span>{tr("Download All as ZIP", "Download All as ZIP")}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Queue */}
      {items.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-3 w-16">{tr("Foto", "Preview")}</th>
                  <th className="py-2.5 px-3">{tr("Nama File", "File")}</th>
                  <th className="py-2.5 px-3 w-28">{tr("Asli", "Original")}</th>
                  <th className="py-2.5 px-3 w-28">{tr("Hasil", "Compressed")}</th>
                  <th className="py-2.5 px-3 w-24">{tr("Hemat", "Saved")}</th>
                  <th className="py-2.5 px-3 w-36 text-right">{tr("Aksi", "Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const pct =
                    item.status === "done" && item.originalSize > 0
                      ? Math.round(
                          ((item.originalSize - item.outputSize) /
                            item.originalSize) *
                            100
                        )
                      : 0;
                  return (
                    <tr key={item.id}>
                      <td className="py-2 px-3">
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="w-11 h-11 object-cover rounded border border-slate-200 bg-slate-100"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-slate-900 break-all">
                          {item.outputName}
                        </div>
                        {item.width > 0 && (
                          <div className="text-[10px] font-mono text-slate-500">
                            {item.width}×{item.height}px
                          </div>
                        )}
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
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === "done" && item.outputBlob && (
                            <button
                              type="button"
                              onClick={() =>
                                triggerBlobDownload(item.outputBlob!, item.outputName)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700 cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label={tr("Hapus gambar", "Remove image")}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
        toolLabel={tr("Bulk Image Compressor", "Bulk Image Compressor")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
