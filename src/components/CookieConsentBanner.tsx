import React, { useEffect, useState } from "react";
import { Cookie, Settings2, ShieldCheck, X } from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import type { SeoModuleId } from "../seo/pageMeta";

export const COOKIE_CONSENT_KEY = "figxo_cookie_consent_v1";
export const OPEN_COOKIE_SETTINGS_EVENT = "figxo:open-cookie-settings";

export interface CookieConsentChoice {
  analytics: boolean;
  ads: boolean;
  updatedAt: string;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function getSavedCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentChoice>;
    if (typeof parsed.analytics !== "boolean" || typeof parsed.ads !== "boolean") {
      return null;
    }
    return {
      analytics: parsed.analytics,
      ads: parsed.ads,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function applyGoogleConsentUpdate(choice: {
  analytics: boolean;
  ads: boolean;
}): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("consent", "update", {
    analytics_storage: choice.analytics ? "granted" : "denied",
    ad_storage: choice.ads ? "granted" : "denied",
    ad_user_data: choice.ads ? "granted" : "denied",
    ad_personalization: choice.ads ? "granted" : "denied",
  });
}

export function openCookieSettings(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

interface CookieConsentBannerProps {
  onNavigateModule: (mod: SeoModuleId) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  onNavigateModule,
}) => {
  const { tr } = useUiLanguage();
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [adsEnabled, setAdsEnabled] = useState(true);

  useEffect(() => {
    const saved = getSavedCookieConsent();
    if (!saved) {
      setVisible(true);
    } else {
      setAnalyticsEnabled(saved.analytics);
      setAdsEnabled(saved.ads);
      applyGoogleConsentUpdate(saved);
    }

    const onOpen = () => {
      const latest = getSavedCookieConsent();
      if (latest) {
        setAnalyticsEnabled(latest.analytics);
        setAdsEnabled(latest.ads);
      } else {
        setAnalyticsEnabled(true);
        setAdsEnabled(true);
      }
      setShowCustomize(true);
      setVisible(true);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, []);

  const persistChoice = (analytics: boolean, ads: boolean) => {
    const payload: CookieConsentChoice = {
      analytics,
      ads,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    setAnalyticsEnabled(analytics);
    setAdsEnabled(ads);
    applyGoogleConsentUpdate({ analytics, ads });
    setVisible(false);
    setShowCustomize(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={tr("Pengaturan Cookie & Privasi", "Cookie & Privacy Settings")}
      className="fixed bottom-4 left-4 right-4 z-[90] mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
            <Cookie className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-slate-900">
              {tr("Preferensi Cookie & Privasi", "Cookie & Privacy Preferences")}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              {tr(
                "Kami menggunakan penyimpanan lokal yang esensial agar alat berfungsi. Dengan persetujuan Anda, Google Analytics 4 dan Google AdSense dapat menggunakan cookie (Google Consent Mode v2) untuk pengukuran trafik dan penayangan iklan relevan, termasuk bagi pengunjung EEA/UK/Swiss.",
                "We use essential local storage so tools function properly. With your consent, Google Analytics 4 and Google AdSense may use cookies (Google Consent Mode v2) for analytics and relevant ads, including for EEA/UK/Swiss visitors."
              )}{" "}
              <button
                type="button"
                onClick={() => onNavigateModule("privacy")}
                className="font-semibold text-slate-900 underline hover:text-emerald-700 cursor-pointer"
              >
                {tr("Kebijakan Privasi", "Privacy Policy")}
              </button>
              {" · "}
              <button
                type="button"
                onClick={() => onNavigateModule("terms")}
                className="font-semibold text-slate-900 underline hover:text-emerald-700 cursor-pointer"
              >
                {tr("Ketentuan Layanan", "Terms")}
              </button>
            </p>
          </div>
        </div>
        {getSavedCookieConsent() && (
          <button
            type="button"
            aria-label={tr("Tutup", "Close")}
            onClick={() => {
              setVisible(false);
              setShowCustomize(false);
            }}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showCustomize && (
        <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                {tr("Esensial (Selalu Aktif)", "Essential (Always Active)")}
              </p>
              <p className="text-[11px] text-slate-600">
                {tr(
                  "Menyimpan preferensi bahasa, tampilan, dan data alat di browser Anda (localStorage).",
                  "Stores language, display preferences, and tool data locally in your browser."
                )}
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-emerald-700">
              {tr("Wajib", "Required")}
            </span>
          </div>

          <label className="flex items-start justify-between gap-3 border-t border-slate-200 pt-2 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                {tr("Analitik (Google Analytics 4)", "Analytics (Google Analytics 4)")}
              </p>
              <p className="text-[11px] text-slate-600">
                {tr(
                  "Membantu kami memahami halaman mana yang paling bermanfaat (G-FNVWHWTMN5).",
                  "Helps us understand which pages are most useful (G-FNVWHWTMN5)."
                )}
              </p>
            </div>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
          </label>

          <label className="flex items-start justify-between gap-3 border-t border-slate-200 pt-2 cursor-pointer">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                {tr("Iklan & Personalisasi (Google AdSense)", "Advertising (Google AdSense)")}
              </p>
              <p className="text-[11px] text-slate-600">
                {tr(
                  "Mengizinkan ad_storage, ad_user_data, dan ad_personalization untuk penayangan iklan relevan.",
                  "Allows ad_storage, ad_user_data, and ad_personalization for relevant ads."
                )}
              </p>
            </div>
            <input
              type="checkbox"
              checked={adsEnabled}
              onChange={(e) => setAdsEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
            />
          </label>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => persistChoice(false, false)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          {tr("Tolak Non-Esensial", "Reject Non-Essential")}
        </button>

        {showCustomize ? (
          <button
            type="button"
            onClick={() => persistChoice(analyticsEnabled, adsEnabled)}
            className="rounded-md border border-slate-900 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            {tr("Simpan Pilihan", "Save Preferences")}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowCustomize(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Settings2 className="h-3.5 w-3.5" />
            {tr("Atur Preferensi", "Customize")}
          </button>
        )}

        <button
          type="button"
          onClick={() => persistChoice(true, true)}
          className="rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          {tr("Terima Semua", "Accept All")}
        </button>
      </div>
    </div>
  );
};
