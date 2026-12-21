import React from "react";
import {
  Check,
  DatabaseBackup,
  ExternalLink,
  Globe,
  Moon,
  Mountain,
  RotateCcw,
  Sun,
  Terminal,
} from "lucide-react";
import type { UiLanguage } from "../i18n/UiLanguageContext";
import { clampContrastValue } from "../utils/contrastTheme";

export type HeaderThemePalette =
  | "pale-white"
  | "desert-storm"
  | "dark-navy"
  | "dark-green";
export type HeaderFontScaleMode = "normal" | "senior" | "xlarge";

interface HeaderPreferencesPopoverProps {
  language: UiLanguage;
  themePalette: HeaderThemePalette;
  fontScale: HeaderFontScaleMode;
  fontContrast: number;
  onChangeLanguage: (lang: UiLanguage) => void;
  onChangeTheme: (theme: HeaderThemePalette) => void;
  onChangeFontScale: (scale: HeaderFontScaleMode) => void;
  onChangeContrast: (contrast: number) => void;
  onOpenBackup: () => void;
  onClose: () => void;
}

export const FlagGlyph: React.FC<{ lang: UiLanguage }> = ({ lang }) =>
  lang === "id" ? (
    <svg
      viewBox="0 0 18 12"
      className="w-4 h-3 rounded-[2px] border border-slate-300 shrink-0"
      aria-hidden="true"
    >
      <rect width="18" height="6" y="0" fill="#DC2626" />
      <rect width="18" height="6" y="6" fill="#FFFFFF" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 18 12"
      className="w-4 h-3 rounded-[2px] border border-slate-300 shrink-0"
      aria-hidden="true"
    >
      <rect width="18" height="12" fill="#1D4ED8" />
      <path d="M0 0L18 12M18 0L0 12" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M0 0L18 12M18 0L0 12" stroke="#DC2626" strokeWidth="1" />
      <path d="M9 0V12M0 6H18" stroke="#FFFFFF" strokeWidth="3.4" />
      <path d="M9 0V12M0 6H18" stroke="#DC2626" strokeWidth="2" />
    </svg>
  );

const THEME_OPTIONS: Array<{
  id: HeaderThemePalette;
  labelId: string;
  labelEn: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "pale-white", labelId: "Pale White", labelEn: "Pale White", Icon: Sun },
  { id: "desert-storm", labelId: "Desert", labelEn: "Desert", Icon: Mountain },
  { id: "dark-navy", labelId: "Dark Navy", labelEn: "Dark Navy", Icon: Moon },
  { id: "dark-green", labelId: "Terminal", labelEn: "Terminal", Icon: Terminal },
];

const FONT_OPTIONS: Array<{
  id: HeaderFontScaleMode;
  labelId: string;
  labelEn: string;
  iconSize: string;
  strokeWidth: number;
  plus: boolean;
}> = [
  {
    id: "normal",
    labelId: "Normal",
    labelEn: "Normal",
    iconSize: "w-3 h-3",
    strokeWidth: 2,
    plus: false,
  },
  {
    id: "senior",
    labelId: "Besar",
    labelEn: "Large",
    iconSize: "w-3.5 h-3.5",
    strokeWidth: 2.25,
    plus: false,
  },
  {
    id: "xlarge",
    labelId: "Ekstra",
    labelEn: "Extra",
    iconSize: "w-4 h-4",
    strokeWidth: 2.4,
    plus: true,
  },
];

const AGlyph: React.FC<{
  iconSize: string;
  strokeWidth: number;
  plus: boolean;
}> = ({ iconSize, strokeWidth, plus }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={iconSize}
    aria-hidden="true"
  >
    <path d={plus ? "M3.5 19L9 5L14.5 19" : "M5 19L12 5L19 19"} />
    <path d={plus ? "M5.5 14.5H12.5" : "M7.5 14.5H16.5"} />
    {plus && <path d="M18.5 7V13M15.5 10H21.5" />}
  </svg>
);

export const HeaderPreferencesPopover: React.FC<HeaderPreferencesPopoverProps> = ({
  language,
  themePalette,
  fontScale,
  fontContrast,
  onChangeLanguage,
  onChangeTheme,
  onChangeFontScale,
  onChangeContrast,
  onOpenBackup,
  onClose,
}) => {
  const isEn = language === "en";
  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  return (
    <div
      role="dialog"
      aria-label={tr("Tampilan & Pengaturan Cepat", "Display & Quick Settings")}
      className="floating-submenu absolute right-0 top-full mt-2 w-[min(296px,calc(100vw-1rem))] rounded-xl p-3.5 z-50 space-y-3.5 max-h-[calc(100vh-5rem)] overflow-y-auto"
    >
      {/* Language (shown on mobile inside popover so header stays ultra-clean) */}
      <div className="sm:hidden space-y-1.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
          {tr("Bahasa Antarmuka", "Interface Language")}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: "en" as const, label: "English" },
              { id: "id" as const, label: "Indonesia" },
            ] as const
          ).map(({ id, label }) => {
            const active = language === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeLanguage(id)}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  active
                    ? "floating-submenu-item-active text-slate-900"
                    : "floating-submenu-item text-slate-700"
                }`}
              >
                <FlagGlyph lang={id} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Theme */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
          {tr("Palet Warna", "Color Theme")}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {THEME_OPTIONS.map(({ id, labelId, labelEn, Icon }) => {
            const active = themePalette === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeTheme(id)}
                className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg text-xs cursor-pointer ${
                  active
                    ? "floating-submenu-item-active text-slate-900 font-semibold"
                    : "floating-submenu-item text-slate-700"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isEn ? labelEn : labelId}</span>
                </span>
                {active && <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Text Size */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            {tr("Ukuran Huruf", "Text Size")}
          </span>
          <span className="text-[10px] text-slate-500">
            {tr("Ramah baca 52+", "Reading comfort")}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {FONT_OPTIONS.map(({ id, labelId, labelEn, iconSize, strokeWidth, plus }) => {
            const active = fontScale === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFontScale(id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1.5 rounded-lg text-[11px] cursor-pointer ${
                  active
                    ? "floating-submenu-item-active text-slate-900 font-semibold"
                    : "floating-submenu-item text-slate-700"
                }`}
              >
                <span className="h-4 inline-flex items-center justify-center">
                  <AGlyph iconSize={iconSize} strokeWidth={strokeWidth} plus={plus} />
                </span>
                <span>{isEn ? labelEn : labelId}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contrast Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
            {tr("Kontras Huruf / Latar", "Font / BG Contrast")}
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[11px] font-bold text-emerald-700 tabular-nums">
              {fontContrast}/100
            </span>
            {fontContrast !== 50 && (
              <button
                type="button"
                onClick={() => onChangeContrast(50)}
                title={tr("Reset ke 50", "Reset to 50")}
                aria-label={tr("Reset kontras ke 50", "Reset contrast to 50")}
                className="p-0.5 rounded text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={fontContrast}
          onChange={(e) => onChangeContrast(clampContrastValue(e.target.value))}
          aria-label={tr(
            "Skala kontras huruf dan latar 0 sampai 100",
            "Font and background contrast scale 0 to 100"
          )}
          className="w-full h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-emerald-600"
        />
        <div className="grid grid-cols-4 gap-1">
          {([20, 50, 80, 100] as const).map((preset) => {
            const active = fontContrast === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeContrast(preset)}
                className={`py-1 px-1 text-[11px] font-mono font-medium rounded cursor-pointer ${
                  active
                    ? "btn-cta-accent border border-transparent"
                    : "floating-submenu-item text-slate-700"
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Utilities & External Link */}
      <div className="pt-2.5 border-t floating-submenu-divider space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenBackup();
          }}
          className="lg:hidden floating-submenu-item w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-800 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <DatabaseBackup className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>{tr("Backup & Restore (JSON)", "Backup & Restore (JSON)")}</span>
          </span>
        </button>

        <a
          href="https://domainname.web.id"
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className="floating-submenu-item w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-800"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span className="truncate">
              {tr("Cari Ide Domain (domainname.web.id)", "Domain Ideas (domainname.web.id)")}
            </span>
          </span>
          <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
        </a>
      </div>
    </div>
  );
};
