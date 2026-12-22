'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, FileText, Image as ImageIcon, QrCode, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  exportCardToDocx,
  exportElementToPdf,
  exportElementToPng,
  type CardExportData,
} from '@/features/cv/export-utils';

export type CardStylePreset = 'cream' | 'obsidian' | 'terracotta' | 'swiss';

const CARD_THEMES: Array<{
  id: CardStylePreset;
  label: string;
  containerClass: string;
  titleClass: string;
  mutedClass: string;
  accentClass: string;
  borderClass: string;
}> = [
  {
    id: 'cream',
    label: 'Cream Paper',
    containerClass: 'bg-surface text-ink border-hairline',
    titleClass: 'text-ink',
    mutedClass: 'text-ink-muted',
    accentClass: 'text-accent',
    borderClass: 'border-hairline',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    containerClass: 'bg-zinc-950 text-zinc-50 border-zinc-800',
    titleClass: 'text-zinc-50',
    mutedClass: 'text-zinc-400',
    accentClass: 'text-emerald-400',
    borderClass: 'border-zinc-800',
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    containerClass: 'bg-accent text-white border-accent',
    titleClass: 'text-white',
    mutedClass: 'text-white/80',
    accentClass: 'text-white',
    borderClass: 'border-white/25',
  },
  {
    id: 'swiss',
    label: 'Swiss Grid',
    containerClass: 'bg-canvas text-ink border-ink',
    titleClass: 'text-ink',
    mutedClass: 'text-ink-muted',
    accentClass: 'text-accent',
    borderClass: 'border-ink/20',
  },
];

const QR_PRESETS = [
  { label: 'arpan.page', url: 'https://arpan.page' },
  { label: 'CV / Resume', url: 'https://arpan.page/cv' },
  { label: 'Arhym App', url: 'https://arpan.page/arhym' },
  { label: 'Live Scores', url: 'https://scores.arpan.page' },
];

export interface CardMakerProps {
  initialData: CardExportData;
}

export function CardMaker({ initialData }: CardMakerProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [card, setCard] = useState<CardExportData>(initialData);
  const [preset, setPreset] = useState<CardStylePreset>('cream');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [busyFormat, setBusyFormat] = useState<'png' | 'pdf' | 'docx' | null>(null);

  useEffect(() => {
    let active = true;
    const targetUrl = card.qrUrl.trim() || 'https://arpan.page';
    void QRCode.toDataURL(targetUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [card.qrUrl]);

  const theme = CARD_THEMES.find((t) => t.id === preset) ?? CARD_THEMES[0]!;

  const handleExport = async (format: 'png' | 'pdf' | 'docx') => {
    if (busyFormat) return;
    setBusyFormat(format);
    try {
      const slugName = `${card.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'studio'}-card`;
      if (format === 'png' && cardRef.current) {
        await exportElementToPng(cardRef.current, `${slugName}.png`);
      } else if (format === 'pdf' && cardRef.current) {
        await exportElementToPdf(cardRef.current, `${slugName}.pdf`, 'card');
      } else if (format === 'docx') {
        await exportCardToDocx(card, qrDataUrl, `${slugName}.docx`);
      }
    } finally {
      setBusyFormat(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* Left: Controls */}
      <div className="lg:col-span-5 rounded-3xl border border-hairline bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-hairline/70 pb-3">
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">Identity Card Studio</h2>
          </div>
          <span className="studio-type-mono text-[10px] uppercase text-ink-muted">Live QR</span>
        </div>

        {/* Style Presets */}
        <div className="space-y-2">
          <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
            Card Surface
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2">
            {CARD_THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id)}
                className={cn(
                  'min-h-10 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer',
                  preset === item.id
                    ? 'border-ink bg-ink text-canvas font-semibold'
                    : 'border-hairline bg-canvas text-ink-muted hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Editable Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">Full Name</span>
            <input
              type="text"
              value={card.name}
              onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
              Role / Title
            </span>
            <input
              type="text"
              value={card.role}
              onChange={(e) => setCard((c) => ({ ...c, role: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
              Badge Kicker
            </span>
            <input
              type="text"
              value={card.badge}
              onChange={(e) => setCard((c) => ({ ...c, badge: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">Tagline</span>
            <input
              type="text"
              value={card.tagline}
              onChange={(e) => setCard((c) => ({ ...c, tagline: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">Email</span>
            <input
              type="email"
              value={card.email}
              onChange={(e) => setCard((c) => ({ ...c, email: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">Phone</span>
            <input
              type="text"
              value={card.phone}
              onChange={(e) => setCard((c) => ({ ...c, phone: e.target.value }))}
              className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </label>
        </div>

        {/* QR Target Presets + Custom URL */}
        <div className="space-y-2">
          <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
            QR Destination URL
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QR_PRESETS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setCard((c) => ({ ...c, qrUrl: p.url }))}
                className={cn(
                  'min-h-9 rounded-full border px-3 py-1 studio-type-mono text-[10px] uppercase cursor-pointer transition-colors',
                  card.qrUrl === p.url
                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                    : 'border-hairline bg-canvas text-ink-muted hover:text-ink',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="url"
            value={card.qrUrl}
            onChange={(e) => setCard((c) => ({ ...c, qrUrl: e.target.value }))}
            placeholder="https://arpan.page"
            className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 font-mono text-xs text-ink outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Right: Live Card Preview & Export Actions */}
      <div className="lg:col-span-7 space-y-5">
        <div className="rounded-3xl border border-hairline bg-surface-elevated/60 p-4 sm:p-8 flex items-center justify-center">
          <div
            ref={cardRef}
            className={cn(
              'w-full max-w-[540px] rounded-3xl border p-6 sm:p-8 shadow-xl transition-colors',
              theme.containerClass,
            )}
          >
            <div className="flex flex-col sm:flex-row sm:items-stretch justify-between gap-6">
              <div className="flex flex-col justify-between gap-5 min-w-0 flex-1">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 studio-type-mono text-[10px] uppercase tracking-widest font-semibold">
                    <Sparkles className={cn('h-3.5 w-3.5', theme.accentClass)} aria-hidden="true" />
                    <span className={theme.accentClass}>{card.badge}</span>
                  </div>
                  <h3 className={cn('text-2xl sm:text-3xl font-bold tracking-tight', theme.titleClass)}>
                    {card.name}
                  </h3>
                  <p className={cn('text-xs sm:text-sm font-medium leading-snug', theme.mutedClass)}>
                    {card.role}
                  </p>
                </div>

                {card.tagline ? (
                  <p className={cn('text-xs italic border-l-2 pl-3', theme.borderClass, theme.mutedClass)}>
                    {card.tagline}
                  </p>
                ) : null}

                <div className={cn('space-y-1 border-t pt-3 font-mono text-[11px]', theme.borderClass)}>
                  <p className="truncate">{card.email}</p>
                  <p className="truncate">{card.phone}</p>
                  <p className={cn('truncate', theme.mutedClass)}>{card.location}</p>
                </div>
              </div>

              {/* QR Code Block */}
              <div className="flex sm:flex-col items-center justify-between sm:justify-center gap-3 shrink-0">
                <div className="rounded-2xl bg-white p-2.5 shadow-sm border border-black/10">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${card.qrUrl}`}
                      className="h-28 w-28 sm:h-32 sm:w-32 block"
                    />
                  ) : (
                    <div className="h-28 w-28 sm:h-32 sm:w-32 grid place-items-center text-[10px] text-black/50 font-mono">
                      QR...
                    </div>
                  )}
                </div>
                <div className="text-left sm:text-center space-y-0.5 max-w-[140px]">
                  <p className={cn('studio-type-mono text-[9px] uppercase tracking-wider font-semibold', theme.accentClass)}>
                    Scan to Open
                  </p>
                  <p className={cn('font-mono text-[10px] truncate', theme.mutedClass)}>
                    {card.qrUrl.replace(/^https?:\/\//, '')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="rounded-2xl border border-hairline bg-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <span className="studio-type-mono text-[11px] uppercase text-ink-muted">
            Export Identity Card
          </span>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={() => void handleExport('png')}
              className="flex-1 sm:flex-initial inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>{busyFormat === 'png' ? 'Exporting...' : 'PNG'}</span>
            </button>
            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={() => void handleExport('pdf')}
              className="flex-1 sm:flex-initial inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-hairline bg-canvas px-4 py-2 text-xs font-semibold text-ink hover:border-ink cursor-pointer disabled:opacity-60"
            >
              <Download className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>{busyFormat === 'pdf' ? 'Exporting...' : 'PDF'}</span>
            </button>
            <button
              type="button"
              disabled={busyFormat !== null}
              onClick={() => void handleExport('docx')}
              className="flex-1 sm:flex-initial inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-canvas hover:bg-accent cursor-pointer disabled:opacity-60"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>{busyFormat === 'docx' ? 'Exporting...' : 'DOCX'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
