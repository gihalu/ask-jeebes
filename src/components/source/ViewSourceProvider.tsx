"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { isSourceId, type SourceId } from "@/lib/source-files";
import { SourceViewer } from "./SourceViewer";

interface ViewSourceState {
  /** Whether "View code" mode is on, which shows a code button on each section. */
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  openSource: (id: SourceId) => void;
}

const ViewSourceContext = createContext<ViewSourceState | null>(null);

export function useViewSource() {
  const state = useContext(ViewSourceContext);
  if (!state) {
    throw new Error("useViewSource must be used inside <ViewSourceProvider>");
  }
  return state;
}

/**
 * Holds "View code" mode and the open code viewer. Any element marked with
 * data-source="<id>" can also be opened with Ctrl+click (Cmd+click on a Mac),
 * whether or not the mode is on. The buttons are the main way in; the click
 * is a shortcut for mouse users.
 */
export function ViewSourceProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [openId, setOpenId] = useState<SourceId | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.button !== 0) return;
      const target = event.target as Element | null;
      // Leave modified clicks on links alone: they open in a new tab.
      if (!target || target.closest("a")) return;
      const id = target.closest<HTMLElement>("[data-source]")?.dataset.source;
      if (!id || !isSourceId(id)) return;

      // Capture phase, so the section's own click handler doesn't also run.
      event.preventDefault();
      event.stopPropagation();
      setOpenId(id);
    };
    window.addEventListener("click", onClick, { capture: true });
    return () =>
      window.removeEventListener("click", onClick, { capture: true });
  }, []);

  const openSource = useCallback((id: SourceId) => setOpenId(id), []);
  const value = useMemo(
    () => ({ enabled, setEnabled, openSource }),
    [enabled, openSource],
  );

  return (
    <ViewSourceContext.Provider value={value}>
      {children}
      {openId && (
        <SourceViewer
          key={openId}
          id={openId}
          onClose={() => setOpenId(null)}
        />
      )}
    </ViewSourceContext.Provider>
  );
}
