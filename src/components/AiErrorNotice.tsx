import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  RefreshCw,
  ServerCrash,
  WifiOff,
  CheckCircle2,
  XCircle,
  KeyRound,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import {
  buildParsedAiError,
  checkServerApiHealth,
} from "../utils/aiErrorHelper";

interface AiErrorNoticeProps {
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  onDismiss?: () => void;
  compact?: boolean;
}

export const AiErrorNotice: React.FC<AiErrorNoticeProps> = ({
  message,
  onRetry,
  isRetrying = false,
  onDismiss,
  compact = false,
}) => {
  const { tr } = useUiLanguage();
  const info = buildParsedAiError(message);

  const [cooldown, setCooldown] = useState<number>(
    info.kind === "quota" ? 20 : info.kind === "busy" ? 5 : 0
  );
  const [healthState, setHealthState] = useState<
    "idle" | "checking" | "online" | "offline"
  >("idle");

  useEffect(() => {
    setCooldown(info.kind === "quota" ? 20 : info.kind === "busy" ? 5 : 0);
    setHealthState("idle");
  }, [message, info.kind]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleCheckConnection = async () => {
    setHealthState("checking");
    const status = await checkServerApiHealth();
    setHealthState(status);
  };

  let style = {
    wrap: "bg-rose-50 border-rose-200 text-rose-900",
    sub: "text-rose-700",
    btn: "bg-rose-700 hover:bg-rose-800 text-white",
    ghostBtn: "border-rose-300 text-rose-800 hover:bg-rose-100",
    title: tr("Analisis Gagal Diproses", "Request Failed"),
    hint: tr(
      "Periksa kembali input Anda lalu coba tekan Retry. Jika berlanjut, gunakan kotak 'Salin Prompt' di bawah halaman.",
      "Double-check your inputs and press Retry. If the issue persists, use the Copy Prompt box below."
    ),
    Icon: AlertTriangle,
  };

  if (info.kind === "quota") {
    style = {
      wrap: "bg-amber-50 border-amber-300 text-amber-950",
      sub: "text-amber-800",
      btn: "bg-amber-700 hover:bg-amber-800 text-white",
      ghostBtn: "border-amber-300 text-amber-900 hover:bg-amber-100",
      title: tr(
        "Kuota AI Sedang Penuh (429)",
        "AI Quota Temporarily Reached (429)"
      ),
      hint: tr(
        "Batas permintaan per menit/hari sedang tercapai. Tunggu sebentar lalu tekan Retry — atau gunakan kotak 'Salin Prompt' di bawah untuk lanjut di ChatGPT/Claude tanpa menunggu.",
        "The per-minute or daily request quota is temporarily full. Wait a moment and hit Retry — or use the Copy Prompt box below to continue immediately in ChatGPT/Claude."
      ),
      Icon: Clock,
    };
  } else if (info.kind === "busy") {
    style = {
      wrap: "bg-orange-50 border-orange-200 text-orange-950",
      sub: "text-orange-800",
      btn: "bg-orange-700 hover:bg-orange-800 text-white",
      ghostBtn: "border-orange-300 text-orange-900 hover:bg-orange-100",
      title: tr("Server AI Sedang Padat (503)", "AI Server Busy (503)"),
      hint: tr(
        "Lonjakan trafik sementara pada model AI. Tunggu beberapa detik lalu coba Retry.",
        "Temporary traffic spike on the AI model. Wait a few seconds and click Retry."
      ),
      Icon: ServerCrash,
    };
  } else if (info.kind === "network") {
    style = {
      wrap: "bg-slate-100 border-slate-300 text-slate-900",
      sub: "text-slate-700",
      btn: "bg-slate-900 hover:bg-slate-800 text-white",
      ghostBtn: "border-slate-300 text-slate-800 hover:bg-slate-200",
      title: tr("Koneksi Terputus / Timeout", "Connection Lost / Timeout"),
      hint: tr(
        "Tidak dapat terhubung ke server API FIGXO. Pastikan koneksi internet aktif lalu cek status server atau tekan Retry.",
        "Could not reach the FIGXO API server. Verify your internet connection, check server status, or click Retry."
      ),
      Icon: WifiOff,
    };
  } else if (info.kind === "auth_config") {
    const isAuthOrBot = /turnstile|login|sesi|token|anti-bot/i.test(message);
    style = {
      wrap: "bg-rose-50 border-rose-300 text-rose-950",
      sub: "text-rose-800",
      btn: "bg-rose-700 hover:bg-rose-800 text-white",
      ghostBtn: "border-rose-300 text-rose-900 hover:bg-rose-100",
      title: isAuthOrBot
        ? tr("Verifikasi Diperlukan", "Verification Required")
        : tr(
            "Layanan AI Server Belum Aktif (403)",
            "Server AI Service Unavailable (403)"
          ),
      hint: isAuthOrBot
        ? message
        : tr(
            "Pengelola situs perlu memeriksa Secret GEMINI_API_KEY di Cloudflare Pages. Sementara itu, Anda tetap bisa memakai kotak 'Salin Prompt' di bawah halaman.",
            "The site administrator needs to verify the server GEMINI_API_KEY secret. Meanwhile, you can still use the Copy Prompt box below."
          ),
      Icon: KeyRound,
    };
  }

  const { Icon } = style;

  return (
    <div
      role="alert"
      className={`border rounded-lg ${compact ? "p-3" : "p-4"} ${style.wrap} space-y-2.5`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold">{style.title}</p>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="text-[11px] underline opacity-75 hover:opacity-100 cursor-pointer"
              >
                {tr("Tutup", "Dismiss")}
              </button>
            )}
          </div>
          <p className={`text-xs leading-relaxed ${style.sub}`}>{style.hint}</p>
          {info.kind === "generic" && (
            <p className="text-[11px] font-mono opacity-80 break-words">
              {message}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pl-6">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={isRetrying}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors ${style.btn}`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRetrying ? "animate-spin" : ""}`}
            />
            {isRetrying
              ? tr("Mencoba ulang...", "Retrying...")
              : cooldown > 0
              ? tr(`Coba Lagi (${cooldown}d)`, `Retry (${cooldown}s)`)
              : tr("Coba Lagi (Retry)", "Retry")}
          </button>
        )}

        <button
          type="button"
          onClick={handleCheckConnection}
          disabled={healthState === "checking"}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border cursor-pointer transition-colors ${style.ghostBtn}`}
        >
          {healthState === "online" ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {tr("Server API: Online", "API Server: Online")}
            </>
          ) : healthState === "offline" ? (
            <>
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
              {tr("Server API: Offline", "API Server: Offline")}
            </>
          ) : (
            <>
              <RefreshCw
                className={`w-3 h-3 ${
                  healthState === "checking" ? "animate-spin" : ""
                }`}
              />
              {healthState === "checking"
                ? tr("Mengecek...", "Checking...")
                : tr("Cek Status Koneksi", "Check Connection")}
            </>
          )}
        </button>
      </div>
    </div>
  );
};
