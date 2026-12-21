import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CornerDownLeft,
  DatabaseBackup,
  History,
  Languages,
  Search,
  Settings2,
  X,
} from "lucide-react";
import { useUiLanguage } from "../i18n/UiLanguageContext";
import { PAGE_SEO_LIST, type SeoModuleId } from "../seo/pageMeta";
import {
  AI_HISTORY_EVENT,
  getAiHistoryEntries,
  type AiHistoryEntry,
} from "../utils/aiHistory";

export interface QuickJumpNavGroup {
  id: SeoModuleId;
  label: string;
  labelEn: string;
  breadcrumb: string;
  breadcrumbEn: string;
  subItems?: Array<{
    id: string;
    label: string;
    labelEn: string;
  }>;
}

interface QuickJumpItem {
  id: string;
  groupLabel: string;
  title: string;
  subtitle: string;
  keywords: string;
  kind: "page" | "subtab" | "history" | "action";
  onSelect: () => void;
}

interface QuickJumpModalProps {
  open: boolean;
  onClose: () => void;
  navItems: QuickJumpNavGroup[];
  onNavigatePage: (mod: SeoModuleId) => void;
  onNavigateSubTab: (mod: SeoModuleId, subId: string) => void;
  onOpenHistory: (entryId?: string | null) => void;
  onToggleLanguage: () => void;
  onOpenCookieSettings: () => void;
  onOpenBackup?: () => void;
}

export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({
  open,
  onClose,
  navItems,
  onNavigatePage,
  onNavigateSubTab,
  onOpenHistory,
  onToggleLanguage,
  onOpenCookieSettings,
  onOpenBackup,
}) => {
  const { isEn, tr } = useUiLanguage();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [historyEntries, setHistoryEntries] = useState<AiHistoryEntry[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    setHistoryEntries(getAiHistoryEntries().slice(0, 8));
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    const sync = () => {
      if (open) setHistoryEntries(getAiHistoryEntries().slice(0, 8));
    };
    window.addEventListener(AI_HISTORY_EVENT, sync);
    return () => window.removeEventListener(AI_HISTORY_EVENT, sync);
  }, [open]);

  const allItems = useMemo<QuickJumpItem[]>(() => {
    const navById = new Map(navItems.map((n) => [n.id, n]));
    const items: QuickJumpItem[] = [];

    // 1. Pages (all SEO pages including Trust/Legal/Methodology)
    for (const page of PAGE_SEO_LIST) {
      const nav = navById.get(page.id);
      const loc = isEn ? page.en : page.idLang;
      const title = nav
        ? isEn
          ? nav.labelEn
          : nav.label
        : loc.breadcrumbName;
      const subtitle = nav
        ? isEn
          ? nav.breadcrumbEn
          : nav.breadcrumb
        : page.path;
      items.push({
        id: `page:${page.id}`,
        groupLabel: tr("Halaman & Modul", "Pages & Modules"),
        title,
        subtitle: `${subtitle} (${page.path})`,
        keywords: `${page.path} ${loc.title} ${loc.keywords} ${loc.description}`.toLowerCase(),
        kind: "page",
        onSelect: () => {
          onNavigatePage(page.id);
          onClose();
        },
      });
    }

    // 2. Sub-tabs
    for (const group of navItems) {
      if (!group.subItems) continue;
      const parentTitle = isEn ? group.labelEn : group.label;
      for (const sub of group.subItems) {
        items.push({
          id: `sub:${group.id}:${sub.id}`,
          groupLabel: tr("Sub-Tab Fitur", "Feature Sub-Tabs"),
          title: isEn ? sub.labelEn : sub.label,
          subtitle: parentTitle,
          keywords: `${parentTitle} ${sub.label} ${sub.labelEn}`.toLowerCase(),
          kind: "subtab",
          onSelect: () => {
            onNavigateSubTab(group.id, sub.id);
            onClose();
          },
        });
      }
    }

    // 3. Quick actions
    items.push(
      {
        id: "action:history",
        groupLabel: tr("Aksi Cepat", "Quick Actions"),
        title: tr("Buka Riwayat Hasil AI", "Open AI Result History"),
        subtitle: tr(
          "Lihat ulang & bandingkan analisis sebelumnya",
          "Revisit & compare past local analyses"
        ),
        keywords: "history riwayat log compare bandingkan ai",
        kind: "action",
        onSelect: () => {
          onClose();
          onOpenHistory(null);
        },
      },
      {
        id: "action:lang",
        groupLabel: tr("Aksi Cepat", "Quick Actions"),
        title: tr(
          "Ganti Bahasa ke English",
          "Switch Language to Bahasa Indonesia"
        ),
        subtitle: tr("Ubah bahasa antarmuka", "Toggle UI language"),
        keywords: "language bahasa english indonesia toggle id en",
        kind: "action",
        onSelect: () => {
          onToggleLanguage();
          onClose();
        },
      },
      {
        id: "action:cookies",
        groupLabel: tr("Aksi Cepat", "Quick Actions"),
        title: tr("Pengaturan Cookie & Privasi", "Cookie & Privacy Settings"),
        subtitle: tr("Kelola izin analitik & iklan", "Manage analytics & ad consent"),
        keywords: "cookie consent privacy gdpr pengaturan izin",
        kind: "action",
        onSelect: () => {
          onClose();
          onOpenCookieSettings();
        },
      },
      ...(onOpenBackup
        ? [
            {
              id: "action:backup",
              groupLabel: tr("Aksi Cepat", "Quick Actions"),
              title: tr(
                "Backup & Restore Workspace (JSON)",
                "Backup & Restore Workspace (JSON)"
              ),
              subtitle: tr(
                "Ekspor atau pulihkan semua data lokal dalam 1 file JSON",
                "Export or restore all local data in one JSON file"
              ),
              keywords:
                "backup restore export import json cadangkan pulihkan localstorage workspace",
              kind: "action" as const,
              onSelect: () => {
                onClose();
                onOpenBackup();
              },
            },
          ]
        : [])
    );

    // 4. Recent AI History entries
    for (const h of historyEntries) {
      items.push({
        id: `hist:${h.id}`,
        groupLabel: tr("Riwayat AI Terbaru", "Recent AI History"),
        title: h.title,
        subtitle: `${isEn ? h.toolLabelEn : h.toolLabelId} · ${h.resultSummary.slice(0, 70)}`,
        keywords: `${h.title} ${h.toolLabelEn} ${h.toolLabelId} ${h.inputSummary}`.toLowerCase(),
        kind: "history",
        onSelect: () => {
          onClose();
          onOpenHistory(h.id);
        },
      });
    }

    return items;
  }, [
    navItems,
    isEn,
    tr,
    historyEntries,
    onNavigatePage,
    onNavigateSubTab,
    onOpenHistory,
    onToggleLanguage,
    onOpenCookieSettings,
    onOpenBackup,
    onClose,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 26);
    const terms = q.split(/\s+/).filter(Boolean);
    return allItems.filter((item) => {
      const hay = `${item.title} ${item.subtitle} ${item.groupLabel} ${item.keywords}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(
      `[data-qj-index="${activeIndex}"]`
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) =>
        filtered.length === 0 ? 0 : (i + 1) % filtered.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) =>
        filtered.length === 0 ? 0 : (i - 1 + filtered.length) % filtered.length
      );
      return;
    }
    if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      filtered[activeIndex].onSelect();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 backdrop-blur-[1px] pt-16 sm:pt-24 px-3"
      role="dialog"
      aria-modal="true"
      aria-label={tr("Pencarian Cepat", "Quick Jump")}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              "Lompat ke halaman, sub-tab, riwayat AI, atau aksi...",
              "Jump to any page, sub-tab, AI history, or action..."
            )}
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 border border-slate-200 rounded text-slate-500">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label={tr("Tutup pencarian", "Close quick jump")}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div ref={listRef} className="max-h-[60vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              {tr(
                `Tidak ditemukan hasil untuk "${query}".`,
                `No results found for "${query}".`
              )}
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              const prevGroup = idx > 0 ? filtered[idx - 1].groupLabel : null;
              const showHeader = prevGroup !== item.groupLabel;
              return (
                <React.Fragment key={item.id}>
                  {showHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {item.groupLabel}
                    </div>
                  )}
                  <button
                    type="button"
                    data-qj-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white"
                        : "text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-white/15 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.kind === "history" ? (
                          <History className="w-3.5 h-3.5" />
                        ) : item.id === "action:lang" ? (
                          <Languages className="w-3.5 h-3.5" />
                        ) : item.id === "action:cookies" ? (
                          <Settings2 className="w-3.5 h-3.5" />
                        ) : item.id === "action:backup" ? (
                          <DatabaseBackup className="w-3.5 h-3.5" />
                        ) : (
                          <Search className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {item.title}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            active ? "text-slate-300" : "text-slate-500"
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    {active && (
                      <CornerDownLeft className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500">
          <span>
            {tr(
              "Gunakan ↑ ↓ untuk memilih, Enter untuk membuka",
              "Use ↑ ↓ to navigate, Enter to open"
            )}
          </span>
          <span className="font-mono text-[10px]">Ctrl+K / ⌘K</span>
        </div>
      </div>
    </div>
  );
};
