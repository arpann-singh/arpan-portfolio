'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface StudioCliContextValue {
  isOpen: boolean;
  openCli: () => void;
  closeCli: () => void;
  toggleCli: () => void;
}

const StudioCliContext = createContext<StudioCliContextValue | null>(null);

export function StudioCliProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openCli = useCallback(() => setIsOpen(true), []);
  const closeCli = useCallback(() => setIsOpen(false), []);
  const toggleCli = useCallback(() => setIsOpen((prev) => !prev), []);

  // Support opening via URL query: ?cli=true or ?mode=cli
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('cli') === 'true' || params.get('mode') === 'cli') {
        setIsOpen(true);
      }
    }
  }, []);

  // Global keyboard shortcuts: Alt+T, Meta+' or backtick (when not in input)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      // Alt+T / Option+T toggles CLI anywhere
      if (event.altKey && (event.key === 't' || event.key === 'T')) {
        event.preventDefault();
        toggleCli();
        return;
      }

      // Escape closes CLI when open
      if (isOpen && event.key === 'Escape') {
        event.preventDefault();
        closeCli();
        return;
      }

      // Backtick ` toggles CLI when not typing in form inputs
      if (!isInput && event.key === '`' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        toggleCli();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, toggleCli, closeCli]);

  const value = useMemo(
    () => ({
      isOpen,
      openCli,
      closeCli,
      toggleCli,
    }),
    [isOpen, openCli, closeCli, toggleCli],
  );

  return (
    <StudioCliContext.Provider value={value}>
      {children}
    </StudioCliContext.Provider>
  );
}

export function useStudioCli(): StudioCliContextValue {
  const ctx = useContext(StudioCliContext);
  if (!ctx) {
    // Return safe fallback if mounted outside provider
    return {
      isOpen: false,
      openCli: () => {},
      closeCli: () => {},
      toggleCli: () => {},
    };
  }
  return ctx;
}
