import React from "react";
import {
  ArrowLeft,
  BookOpenCheck,
  Compass,
  FileQuestion,
  Home,
  Search,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { PAGE_SEO_LIST, type SeoModuleId } from "../seo/pageMeta";

interface NotFoundPageProps {
  requestedPath: string;
  onNavigateModule: (mod: SeoModuleId) => void;
  onOpenQuickJump: () => void;
}

const FEATURED_TOOL_IDS: SeoModuleId[] = [
  "dashboard",
  "aiguard",
  "rescue",
  "gtrends",
  "adsense",
  "toolideas",
  "domains",
  "blueprint",
  "brief",
  "links",
  "glossary",
  "howto",
];

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  requestedPath,
  onNavigateModule,
  onOpenQuickJump,
}) => {
  const { isEn, tr } = useUiLanguage();

  const featuredPages = FEATURED_TOOL_IDS.map((id) =>
    PAGE_SEO_LIST.find((entry) => entry.id === id)
  ).filter((entry): entry is (typeof PAGE_SEO_LIST)[number] => Boolean(entry));

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    mod: SeoModuleId
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigateModule(mod);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-4 sm:py-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
            <FileQuestion className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                HTTP 404
              </span>
              <span className="text-xs font-medium text-slate-500">
                {tr("Tidak Diindeks (noindex, follow)", "Not Indexed (noindex, follow)")}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {tr("Halaman Tidak Ditemukan", "Page Not Found")}
            </h1>

            <p className="text-sm leading-relaxed text-slate-600">
              {tr(
                "Alamat URL berikut tidak cocok dengan halaman atau alat mana pun di FIGXO. Mungkin tautan salah ketik atau halaman sudah dipindahkan.",
                "The URL below does not match any page or tool on FIGXO. The link may contain a typo or the page may have moved."
              )}
            </p>

            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800 break-all">
              {requestedPath || "/"}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigateModule("dashboard")}
                className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
              >
                <Home className="h-3.5 w-3.5" />
                {tr("Kembali ke Dashboard", "Back to Dashboard")}
              </button>

              <button
                type="button"
                onClick={onOpenQuickJump}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                {tr("Cari Fitur (Ctrl+K)", "Search Tools (Ctrl+K)")}
              </button>

              <button
                type="button"
                onClick={() => onNavigateModule("quiz")}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" />
                {tr("Quiz Pilih Tool", "Tool Picker Quiz")}
              </button>

              <button
                type="button"
                onClick={() => onNavigateModule("howto")}
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                {tr("Panduan How To", "How To Guide")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            {tr("Jelajahi Alat FIGXO yang Tersedia", "Explore Available FIGXO Tools")}
          </h2>
          {typeof window !== "undefined" && window.history.length > 1 && (
            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr("Halaman Sebelumnya", "Previous Page")}
            </button>
          )}
        </div>

        <nav
          aria-label={tr("Direktori Alat FIGXO", "FIGXO Tool Directory")}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {featuredPages.map((entry) => {
            const loc = isEn ? entry.en : entry.idLang;
            return (
              <a
                key={entry.id}
                href={entry.path}
                onClick={(e) => handleLinkClick(e, entry.id)}
                className="group rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-slate-300 hover:bg-white"
              >
                <p className="text-xs font-semibold text-slate-900 group-hover:text-emerald-700">
                  {loc.breadcrumbName}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                  {loc.description}
                </p>
                <p className="mt-2 font-mono text-[10px] text-slate-400">
                  {entry.path}
                </p>
              </a>
            );
          })}
        </nav>
      </section>
    </div>
  );
};
