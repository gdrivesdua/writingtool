import React, { useEffect, useRef } from "react";
import { useUiLanguage } from "../i18n/UiLanguageContext";

const KOMEN_EMBED_SRC = "https://komen.web.id/embed.js";
const KOMEN_DOMAIN = "figxo.com";
const KOMEN_VERIFY_TOKEN = "km-47814b9386d0";

declare global {
  interface Window {
    __komenCleanup?: () => void;
  }
}

interface KomenThreadProps {
  /** Changes when the active SPA page changes so embed.js re-binds to the updated URL. */
  threadKey: string;
  /** Matches the host theme so the iframe embed renders cleanly in light or dark mode. */
  themeMode: "light" | "dark";
}

function cleanupKomenEmbed(container?: HTMLDivElement | null) {
  if (typeof window !== "undefined" && typeof window.__komenCleanup === "function") {
    try {
      window.__komenCleanup();
    } catch {
      // ignore cleanup failure from external widget
    }
  }
  document
    .querySelectorAll('script[data-komen-embed="true"]')
    .forEach((el) => el.remove());
  if (container) {
    container.innerHTML = "";
  }
}

export const KomenThread: React.FC<KomenThreadProps> = ({
  threadKey,
  themeMode,
}) => {
  const { lang } = useUiLanguage();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Defer by a tick so App.tsx's pushState & <html lang> effects finish first,
    // and StrictMode dev remounts don't trigger duplicate script execution.
    const timerId = window.setTimeout(() => {
      if (!container.isConnected) return;

      cleanupKomenEmbed(container);

      const script = document.createElement("script");
      script.src = KOMEN_EMBED_SRC;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.setAttribute("data-komen-embed", "true");
      script.onerror = () => {
        // Fail silently if the external comment host is unreachable or blocked.
      };
      container.parentNode?.insertBefore(script, container.nextSibling);
    }, 0);

    return () => {
      window.clearTimeout(timerId);
      cleanupKomenEmbed(container);
    };
  }, [threadKey, lang, themeMode]);

  return (
    <div
      className="mt-10 pt-6 border-t border-slate-200 w-full min-w-0 max-w-7xl mx-auto"
      data-no-collapse="true"
    >
      <div
        ref={containerRef}
        id="komen-thread"
        className="w-full min-w-0"
        data-domain={KOMEN_DOMAIN}
        data-verify={KOMEN_VERIFY_TOKEN}
        data-per-page="20"
        data-accent="#e66700"
        data-bg="#f7f3f3"
        data-text="#0f172a"
        data-lang={lang}
        data-theme={themeMode}
      />
    </div>
  );
};
