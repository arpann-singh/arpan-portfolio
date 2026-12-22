'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Lock, ShieldCheck, X } from 'lucide-react';
import { cn } from '@/lib/cn';

const DEFAULT_STUDIO_PIN = '2026';

function resolveAdminUrl(): string {
  const configured = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (configured) return configured;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://${host}:8081`;
    }
  }
  return 'http://localhost:8081';
}

export function StealthAdminPortal() {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      setError(null);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.shiftKey &&
        (event.key.toLowerCase() === 'a' || event.key === '.')
      ) {
        event.preventDefault();
        setOpen((prev) => !prev);
        setError(null);
      } else if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('studio:open-stealth-admin', onOpen);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('studio:open-stealth-admin', onOpen);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (open && !unlocked) {
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [open, unlocked]);

  if (!open) return null;

  const expectedPin = process.env.NEXT_PUBLIC_STUDIO_PIN?.trim() || DEFAULT_STUDIO_PIN;
  const adminUrl = resolveAdminUrl();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      setError(null);
      setUnlocked(true);
      setPin('');
    } else {
      setError('Invalid Studio PIN');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close vault"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-canvas/70 backdrop-blur-md"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Stealth Studio Admin Vault"
        className="relative w-full max-w-sm rounded-3xl border border-hairline bg-surface p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between border-b border-hairline/70 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ink text-canvas">
              {unlocked ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="studio-type-mono text-[10px] uppercase tracking-wider text-accent font-semibold">
                Restricted · Vault
              </p>
              <h2 className="text-sm font-bold text-ink">Studio CMS Access</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close vault modal"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!unlocked ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-ink-muted">
              Enter your 4-digit Studio PIN to unlock the admin CMS launcher.
            </p>
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              aria-label="Studio PIN"
              className={cn(
                'w-full rounded-2xl border bg-canvas px-4 py-3 text-center font-mono text-lg tracking-[0.5em] text-ink outline-none transition-colors',
                error ? 'border-accent' : 'border-hairline focus:border-ink',
              )}
            />
            {error ? (
              <p className="text-center studio-type-mono text-[11px] text-accent">{error}</p>
            ) : null}
            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center rounded-2xl bg-ink px-4 py-2.5 studio-type-mono text-xs uppercase font-semibold text-canvas hover:bg-accent transition-colors cursor-pointer"
            >
              Unlock Vault
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-ink-muted">
              Vault unlocked. Launch the Studio Admin CMS workspace directly:
            </p>
            <a
              href={adminUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-accent px-4 py-3 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
            >
              <span>Open Studio Admin CMS</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => {
                setUnlocked(false);
                setOpen(false);
              }}
              className="flex min-h-10 w-full items-center justify-center rounded-2xl border border-hairline bg-canvas px-4 py-2 studio-type-mono text-[11px] uppercase text-ink-muted hover:text-ink cursor-pointer"
            >
              Lock & Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
