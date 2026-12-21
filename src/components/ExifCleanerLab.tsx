import React, { useCallback, useEffect, useRef, useState } from "react";
import exifr from "exifr";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  Loader2,
  MapPin,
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
  triggerBlobDownload,
} from "../utils/imageTools";

interface ParsedMetadata {
  make?: string;
  model?: string;
  dateTimeOriginal?: string;
  iso?: string;
  aperture?: string;
  shutterSpeed?: string;
  focalLength?: string;
  software?: string;
  latitude?: number;
  longitude?: number;
  entryCount: number;
}

function formatShutter(exposureTime: unknown): string | undefined {
  if (typeof exposureTime !== "number" || !Number.isFinite(exposureTime) || exposureTime <= 0) {
    return undefined;
  }
  if (exposureTime >= 1) return `${exposureTime.toFixed(1)}s`;
  return `1/${Math.round(1 / exposureTime)}s`;
}

function formatDateValue(raw: unknown): string | undefined {
  if (!raw) return undefined;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toLocaleString();
  }
  return String(raw);
}

export const ExifCleanerLab: React.FC = () => {
  const { isEn, tr } = useUiLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<ParsedMetadata | null>(null);
  const [cleanSize, setCleanSize] = useState<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = useCallback(
    async (selected: File) => {
      if (!/^image\/(jpeg|jpg|webp)$/i.test(selected.type) && !/\.(jpe?g|webp)$/i.test(selected.name)) {
        setNotice(
          tr(
            "Pilih file foto JPG, JPEG, atau WebP.",
            "Please select a JPG, JPEG, or WebP photo."
          )
        );
        return;
      }

      setNotice(null);
      setCleanSize(null);
      setFile(selected);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(selected);
      });
      setIsScanning(true);

      try {
        const parsed = (await exifr.parse(selected, true)) as Record<string, unknown> | undefined;
        if (!parsed || Object.keys(parsed).length === 0) {
          setMetadata({ entryCount: 0 });
        } else {
          const lat = typeof parsed.latitude === "number" ? parsed.latitude : undefined;
          const lon = typeof parsed.longitude === "number" ? parsed.longitude : undefined;
          const fNumber =
            typeof parsed.FNumber === "number"
              ? `f/${parsed.FNumber}`
              : typeof parsed.ApertureValue === "number"
              ? `f/${parsed.ApertureValue.toFixed(1)}`
              : undefined;
          const focal =
            typeof parsed.FocalLength === "number"
              ? `${parsed.FocalLength}mm`
              : undefined;

          setMetadata({
            make: typeof parsed.Make === "string" ? parsed.Make : undefined,
            model: typeof parsed.Model === "string" ? parsed.Model : undefined,
            dateTimeOriginal: formatDateValue(
              parsed.DateTimeOriginal ?? parsed.CreateDate ?? parsed.ModifyDate
            ),
            iso: parsed.ISO !== undefined ? `ISO ${parsed.ISO}` : undefined,
            aperture: fNumber,
            shutterSpeed: formatShutter(parsed.ExposureTime),
            focalLength: focal,
            software: typeof parsed.Software === "string" ? parsed.Software : undefined,
            latitude: lat,
            longitude: lon,
            entryCount: Object.keys(parsed).length,
          });
        }
      } catch {
        setMetadata({ entryCount: 0 });
      } finally {
        setIsScanning(false);
      }
    },
    [tr]
  );

  const handleCleanAndDownload = async () => {
    if (!file) return;
    setIsCleaning(true);
    setNotice(null);
    try {
      const targetMime =
        file.type === "image/webp" || /\.webp$/i.test(file.name)
          ? "image/webp"
          : "image/jpeg";
      const { img, objectUrl } = await loadImageElementFromFile(file);
      try {
        // Redrawing pixels onto a clean HTML5 canvas drops all EXIF/IPTC/XMP/GPS headers
        const { blob } = await renderCanvasToBlob(img, targetMime, 0.92);
        setCleanSize(blob.size);
        const ext = targetMime === "image/webp" ? "webp" : "jpg";
        const base = file.name.replace(/\.[^/.]+$/, "") || "photo";
        triggerBlobDownload(blob, `${base}-clean.${ext}`);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      setNotice(
        tr(
          "Gagal memproses ulang gambar. Coba gunakan file JPG atau WebP lain.",
          "Failed to re-encode the image. Please try another JPG or WebP file."
        )
      );
    } finally {
      setIsCleaning(false);
    }
  };

  const hasGps =
    metadata?.latitude !== undefined && metadata?.longitude !== undefined;

  const hasVisibleFields = Boolean(
    metadata &&
      (metadata.make ||
        metadata.model ||
        metadata.dateTimeOriginal ||
        metadata.iso ||
        metadata.aperture ||
        metadata.shutterSpeed ||
        metadata.focalLength ||
        metadata.software ||
        hasGps)
  );

  const buildAiPrompt = useCallback(() => {
    if (isEn) {
      return `Act as a digital privacy & image publishing advisor. Review this photo EXIF audit summary before uploading to a public blog or CMS.

File: ${file?.name || "(no file yet)"}
EXIF entries detected: ${metadata?.entryCount ?? 0}
GPS coordinates found: ${hasGps ? "YES (privacy risk)" : "No"}
Camera/Software: ${[metadata?.make, metadata?.model, metadata?.software].filter(Boolean).join(" / ") || "Not present"}

Please provide:
1. Quick privacy checklist before publishing original photos online (especially from smartphones).
2. Whether stripping EXIF hurts Google Image SEO (copyright/creator tags vs privacy).
3. WordPress/Cloudflare workflow tips to auto-clean uploads.`;
    }
    return `Bertindaklah sebagai penasihat privasi digital & publikasi gambar. Tinjau ringkasan audit EXIF foto berikut sebelum diunggah ke blog atau CMS publik.

File: ${file?.name || "(belum ada file)"}
Jumlah entri EXIF terdeteksi: ${metadata?.entryCount ?? 0}
Koordinat GPS ditemukan: ${hasGps ? "YA (risiko privasi)" : "Tidak"}
Kamera/Software: ${[metadata?.make, metadata?.model, metadata?.software].filter(Boolean).join(" / ") || "Tidak ada"}

Mohon berikan:
1. Checklist privasi singkat sebelum mengunggah foto asli dari ponsel ke publik.
2. Apakah menghapus EXIF berdampak pada SEO Gambar Google (privasi vs atribusi).
3. Tips otomatisasi pembersihan metadata saat upload di WordPress/Cloudflare.`;
  }, [file, metadata, hasGps, isEn]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {tr(
              "EXIF Metadata Viewer & Privacy Cleaner",
              "EXIF Metadata Viewer & Privacy Cleaner"
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {tr(
              "Periksa informasi tersembunyi kamera & koordinat GPS di dalam foto, lalu hapus permanen lewat HTML5 Canvas tanpa mengunggah file ke server.",
              "Inspect hidden camera and GPS metadata inside photos, then strip it permanently via HTML5 Canvas without uploading anything."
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

      {/* Upload */}
      <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void handleSelectFile(dropped);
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
            accept="image/jpeg,image/webp"
            onChange={(e) => {
              const chosen = e.target.files?.[0];
              if (chosen) void handleSelectFile(chosen);
              e.target.value = "";
            }}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-emerald-700 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">
            {tr(
              "Seret & lepas foto JPG/JPEG/WebP di sini, atau klik untuk memilih",
              "Drag & drop a JPG/JPEG/WebP photo here, or click to browse"
            )}
          </p>
        </div>
      </section>

      {file && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Preview card */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl shadow-xs p-4 space-y-3">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={file.name}
                className="w-full max-h-72 object-contain rounded-lg bg-slate-100 border border-slate-200"
              />
            )}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-900 truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => {
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                  setFile(null);
                  setMetadata(null);
                  setCleanSize(null);
                }}
                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                aria-label={tr("Hapus foto", "Remove photo")}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">
                  {tr("Ukuran Asli", "Original Size")}
                </div>
                <div className="font-mono font-bold text-slate-900">
                  {formatFileBytes(file.size)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">
                  {tr("Setelah Dibersihkan", "After Cleaning")}
                </div>
                <div className="font-mono font-bold text-emerald-700">
                  {cleanSize !== null ? formatFileBytes(cleanSize) : "—"}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isCleaning || isScanning}
              onClick={() => void handleCleanAndDownload()}
              className="btn-cta-accent w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md text-xs font-semibold disabled:opacity-45 cursor-pointer"
            >
              {isCleaning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {tr(
                  "Hapus Semua Metadata & Download Foto Bersih",
                  "Remove All Metadata & Download Clean Photo"
                )}
              </span>
            </button>
          </section>

          {/* Inspection panel */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
            <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <Camera className="w-3.5 h-3.5 text-emerald-700" />
              {tr("Hasil Inspeksi Metadata EXIF", "EXIF Metadata Inspection")}
            </h2>

            {isScanning ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-8 justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                <span>{tr("Memindai metadata foto...", "Scanning photo metadata...")}</span>
              </div>
            ) : !metadata || (metadata.entryCount === 0 && !hasVisibleFields) ? (
              <div className="flex items-center gap-3 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold">
                    {tr("Foto Sudah Bersih!", "Photo Looks Clean!")}
                  </div>
                  <p className="mt-0.5">
                    {tr(
                      "Tidak ditemukan metadata EXIF atau koordinat lokasi GPS di dalam file ini.",
                      "No EXIF camera headers or GPS coordinates were detected in this file."
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {hasGps && (
                  <div className="flex items-start gap-2.5 rounded-lg bg-rose-50 border border-rose-300 p-3.5 text-xs text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>
                          {tr(
                            "Peringatan Privasi: Koordinat GPS Ditemukan!",
                            "Privacy Warning: GPS Coordinates Found!"
                          )}
                        </span>
                      </div>
                      <p className="font-mono mt-1">
                        Lat: {metadata.latitude!.toFixed(6)}, Lon:{" "}
                        {metadata.longitude!.toFixed(6)}
                      </p>
                      <p className="mt-1">
                        {tr(
                          "Disarankan menghapus metadata sebelum mengunggah foto ini ke internet publik.",
                          "We recommend stripping metadata before publishing this photo online."
                        )}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {tr("Merek & Tipe Kamera", "Camera Make & Model")}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {[metadata.make, metadata.model].filter(Boolean).join(" ") || "—"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {tr("Tanggal Pengambilan", "Date Taken")}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {metadata.dateTimeOriginal || "—"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {tr("Pengaturan Lensa", "Exposure & Lens")}
                    </div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {[
                        metadata.focalLength,
                        metadata.aperture,
                        metadata.shutterSpeed,
                        metadata.iso,
                      ]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {tr("Software Editor", "Editor Software")}
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5 break-all">
                      {metadata.software || "—"}
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500">
                  {tr(
                    `Total ${metadata.entryCount} tag metadata terdeteksi. Menekan tombol bersih akan merender ulang piksel ke <canvas> baru sehingga seluruh header EXIF, XMP, IPTC, dan GPS terhapus permanen.`,
                    `${metadata.entryCount} total metadata tag(s) detected. Cleaning redraws pixels onto a fresh <canvas>, permanently stripping EXIF, XMP, IPTC, and GPS headers.`
                  )}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      <AiPromptBridgeBox
        toolLabel={tr("EXIF Metadata Cleaner", "EXIF Metadata Cleaner")}
        buildPrompt={buildAiPrompt}
      />
    </div>
  );
};
