'use client';

import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, FileText, Image as ImageIcon, Plus, RotateCcw, Trash2, User } from 'lucide-react';
import {
  exportCvToDocx,
  exportElementToPdf,
  exportElementToPng,
  type CvExportData,
} from '@/features/cv/export-utils';

export interface ResumeBuilderProps {
  initialData: CvExportData;
}

export function ResumeBuilder({ initialData }: ResumeBuilderProps) {
  const previewRef = useRef<HTMLElement | null>(null);
  const [data, setData] = useState<CvExportData>(initialData);
  const [docKind, setDocKind] = useState<'cv' | 'resume'>('resume');
  const [withPhoto, setWithPhoto] = useState<boolean>(true);
  const [qrUrl, setQrUrl] = useState<string>('');
  const [busyFormat, setBusyFormat] = useState<'png' | 'pdf' | 'docx' | null>(null);

  useEffect(() => {
    let active = true;
    const target = data.website.trim() || 'https://arpan.page';
    void QRCode.toDataURL(target, { width: 180, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [data.website]);

  const handleExport = async (format: 'png' | 'pdf' | 'docx') => {
    if (busyFormat) return;
    setBusyFormat(format);
    try {
      const variantTag = `${docKind}-${withPhoto ? 'with-photo' : 'no-photo'}`;
      const slug = `${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'arpan'}-${variantTag}`;
      if (format === 'png' && previewRef.current) {
        await exportElementToPng(previewRef.current, `${slug}.png`);
      } else if (format === 'pdf' && previewRef.current) {
        await exportElementToPdf(previewRef.current, `${slug}.pdf`, 'a4');
      } else if (format === 'docx') {
        await exportCvToDocx(
          {
            ...data,
            docKind,
            includePhoto: withPhoto,
            photoUrl: data.photoUrl || '/images/creator-portrait.jpg',
          },
          `${slug}.docx`,
        );
      }
    } finally {
      setBusyFormat(null);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Editor Panel */}
      <div className="xl:col-span-5 rounded-3xl border border-hairline bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/70 pb-3">
          <div>
            <p className="studio-type-mono text-[10px] uppercase text-accent font-semibold">
              Live Builder
            </p>
            <h2 className="text-base font-bold text-ink">Customize CV / Resume</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setData(initialData)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>My Data</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setData({
                  name: 'Your Name',
                  role: 'Software Engineer · Designer',
                  location: 'Bhilai, Chhattisgarh',
                  email: 'email@example.com',
                  phone: '+91 00000 00000',
                  website: 'https://arpan.page',
                  github: '',
                  linkedin: '',
                  summary: 'Concise professional summary highlighting systems impact and craft.',
                  education: [
                    {
                      qualification: 'Bachelor of Technology (B.Tech)',
                      institution: 'University / Institute',
                      period: '2023 – 2027',
                    },
                  ],
                  skills: [{ group: 'core', items: ['TypeScript', 'Next.js', 'Kotlin', 'Firebase'] }],
                  projects: [
                    {
                      title: 'Flagship Project',
                      year: '2026',
                      summary: 'Key architecture, performance outcome, and user impact.',
                    },
                  ],
                  experience: [
                    {
                      role: 'Role Title',
                      organization: 'Organization',
                      period: '2025 – Present',
                      summary: 'Key responsibilities and measurable engineering impact.',
                    },
                  ],
                })
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1 studio-type-mono text-[10px] uppercase text-ink-muted hover:text-ink cursor-pointer"
            >
              <span>Blank A4</span>
            </button>
          </div>
        </div>

        {/* Identity */}
        <div className="space-y-2.5">
          <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
            Identity & Contact
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={data.name}
              onChange={(e) => setData((d) => ({ ...d, name: e.target.value }))}
              placeholder="Full Name"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <input
              type="text"
              value={data.role}
              onChange={(e) => setData((d) => ({ ...d, role: e.target.value }))}
              placeholder="Role / Title"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <input
              type="email"
              value={data.email}
              onChange={(e) => setData((d) => ({ ...d, email: e.target.value }))}
              placeholder="Email"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <input
              type="text"
              value={data.phone}
              onChange={(e) => setData((d) => ({ ...d, phone: e.target.value }))}
              placeholder="Phone"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <input
              type="text"
              value={data.location}
              onChange={(e) => setData((d) => ({ ...d, location: e.target.value }))}
              placeholder="Location"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
            <input
              type="url"
              value={data.website}
              onChange={(e) => setData((d) => ({ ...d, website: e.target.value }))}
              placeholder="Website URL (for QR)"
              className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            />
          </div>
          <textarea
            rows={3}
            value={data.summary}
            onChange={(e) => setData((d) => ({ ...d, summary: e.target.value }))}
            placeholder="Executive summary..."
            className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-accent"
          />
        </div>

        {/* Experience */}
        <div className="space-y-2.5 border-t border-hairline/70 pt-4">
          <div className="flex items-center justify-between">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
              Experience ({data.experience.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setData((d) => ({
                  ...d,
                  experience: [
                    ...d.experience,
                    { role: 'Role', organization: 'Organization', period: '2026', summary: '' },
                  ],
                }))
              }
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-hairline bg-canvas px-2.5 py-1 studio-type-mono text-[10px] uppercase text-accent cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {data.experience.map((exp, idx) => (
            <div key={idx} className="rounded-2xl border border-hairline bg-canvas p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={exp.role}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      experience: d.experience.map((item, i) =>
                        i === idx ? { ...item, role: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Role"
                  className="flex-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
                />
                <button
                  type="button"
                  aria-label="Remove experience"
                  onClick={() =>
                    setData((d) => ({
                      ...d,
                      experience: d.experience.filter((_, i) => i !== idx),
                    }))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-accent cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={exp.organization}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      experience: d.experience.map((item, i) =>
                        i === idx ? { ...item, organization: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Organization"
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
                />
                <input
                  type="text"
                  value={exp.period}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      experience: d.experience.map((item, i) =>
                        i === idx ? { ...item, period: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Period"
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
                />
              </div>
              <textarea
                rows={2}
                value={exp.summary ?? ''}
                onChange={(e) =>
                  setData((d) => ({
                    ...d,
                    experience: d.experience.map((item, i) =>
                      i === idx ? { ...item, summary: e.target.value } : item,
                    ),
                  }))
                }
                placeholder="Summary / Impact"
                className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
              />
            </div>
          ))}
        </div>

        {/* Projects */}
        <div className="space-y-2.5 border-t border-hairline/70 pt-4">
          <div className="flex items-center justify-between">
            <span className="studio-type-mono text-[10px] uppercase text-ink-muted">
              Projects ({data.projects.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setData((d) => ({
                  ...d,
                  projects: [
                    ...d.projects,
                    { title: 'New Project', year: '2026', summary: 'Key impact & stack.' },
                  ],
                }))
              }
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-hairline bg-canvas px-2.5 py-1 studio-type-mono text-[10px] uppercase text-accent cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {data.projects.map((proj, idx) => (
            <div key={idx} className="rounded-2xl border border-hairline bg-canvas p-3 space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={proj.title}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      projects: d.projects.map((item, i) =>
                        i === idx ? { ...item, title: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Project Title"
                  className="flex-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
                />
                <input
                  type="text"
                  value={proj.year}
                  onChange={(e) =>
                    setData((d) => ({
                      ...d,
                      projects: d.projects.map((item, i) =>
                        i === idx ? { ...item, year: e.target.value } : item,
                      ),
                    }))
                  }
                  placeholder="Year"
                  className="w-16 rounded-lg border border-hairline bg-surface px-2 py-1.5 text-xs text-ink outline-none"
                />
                <button
                  type="button"
                  aria-label="Remove project"
                  onClick={() =>
                    setData((d) => ({
                      ...d,
                      projects: d.projects.filter((_, i) => i !== idx),
                    }))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-accent cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={proj.summary}
                onChange={(e) =>
                  setData((d) => ({
                    ...d,
                    projects: d.projects.map((item, i) =>
                      i === idx ? { ...item, summary: e.target.value } : item,
                    ),
                  }))
                }
                placeholder="Project summary"
                className="w-full rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Right Live A4 Preview & Export Bar */}
      <div className="xl:col-span-7 space-y-4">
        <div className="rounded-2xl border border-hairline bg-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-hairline bg-canvas p-1 gap-1">
              <button
                type="button"
                onClick={() => setDocKind('cv')}
                className={`min-h-8 rounded-full px-3 py-1 studio-type-mono text-[10px] uppercase cursor-pointer ${
                  docKind === 'cv' ? 'bg-ink text-canvas font-semibold' : 'text-ink-muted'
                }`}
              >
                CV Format
              </button>
              <button
                type="button"
                onClick={() => setDocKind('resume')}
                className={`min-h-8 rounded-full px-3 py-1 studio-type-mono text-[10px] uppercase cursor-pointer ${
                  docKind === 'resume' ? 'bg-ink text-canvas font-semibold' : 'text-ink-muted'
                }`}
              >
                1-Page Resume
              </button>
            </div>
            <button
              type="button"
              onClick={() => setWithPhoto((p) => !p)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 studio-type-mono text-[10px] uppercase cursor-pointer ${
                withPhoto
                  ? 'border-accent bg-accent/15 text-accent font-semibold'
                  : 'border-hairline bg-canvas text-ink-muted'
              }`}
            >
              <User className="h-3 w-3" aria-hidden="true" />
              <span>{withPhoto ? 'With Photo' : 'Without Photo'}</span>
            </button>
          </div>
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

        <div className="rounded-3xl border border-hairline bg-surface-elevated/50 p-3 sm:p-6 flex justify-center overflow-x-auto">
          <article
            ref={previewRef}
            className="editorial-paper-card w-full max-w-[794px] min-h-[1060px] rounded-xl p-7 sm:p-12 flex flex-col justify-between gap-7 text-ink shadow-lg"
          >
            <div className="space-y-6">
              <header className="border-b-2 border-ink pb-5 flex items-start justify-between gap-5">
                <div className="flex items-start gap-4 min-w-0">
                  {withPhoto ? (
                    <div className="h-24 w-20 rounded-lg overflow-hidden border border-ink/20 bg-surface shrink-0">
                      <img
                        src={data.photoUrl || '/images/creator-portrait.jpg'}
                        alt={data.name}
                        className="h-full w-full object-cover block"
                      />
                    </div>
                  ) : null}
                  <div className="space-y-1 min-w-0">
                    <span className="studio-type-mono text-[9px] uppercase tracking-[0.2em] text-accent font-bold block">
                      {docKind === 'cv' ? 'CURRICULUM VITAE · DIN A4' : 'EXECUTIVE RESUME · DIN A4'}
                    </span>
                    <h1 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight leading-none">
                      {data.name}
                    </h1>
                    <p className="text-xs sm:text-sm font-mono text-ink-muted pt-0.5">{data.role}</p>
                    <p className="text-[11px] font-mono text-ink/75 pt-1">
                      {data.location} · {data.email} · {data.phone}
                    </p>
                  </div>
                </div>
                {qrUrl ? (
                  <div className="rounded-lg bg-white p-1.5 border border-hairline shrink-0 text-center">
                    <img src={qrUrl} alt="Resume QR" className="h-16 w-16 block" />
                    <span className="block font-mono text-[8px] text-ink/60 mt-0.5">SCAN</span>
                  </div>
                ) : null}
              </header>

              {data.summary ? (
                <section className="space-y-1.5">
                  <h2 className="studio-type-mono text-[10px] uppercase tracking-[0.18em] text-accent font-bold border-b border-hairline pb-1">
                    01 · Profile Summary
                  </h2>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-ink/90 pt-1">
                    {data.summary}
                  </p>
                </section>
              ) : null}

              {data.experience.length > 0 ? (
                <section className="space-y-3">
                  <h2 className="studio-type-mono text-[10px] uppercase tracking-[0.18em] text-accent font-bold border-b border-hairline pb-1">
                    02 · Experience &amp; Leadership
                  </h2>
                  <div className="space-y-3 pt-0.5">
                    {data.experience.map((exp, i) => (
                      <div key={i} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-3 text-xs sm:text-[13px] font-semibold">
                          <span>
                            {exp.role}{' '}
                            <span className="font-normal text-ink-muted">— {exp.organization}</span>
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-ink-muted shrink-0">
                            {exp.period}
                          </span>
                        </div>
                        {exp.summary ? (
                          <p className="text-[11.5px] text-ink/80 leading-relaxed">{exp.summary}</p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.projects.length > 0 ? (
                <section className="space-y-3">
                  <h2 className="studio-type-mono text-[10px] uppercase tracking-[0.18em] text-accent font-bold border-b border-hairline pb-1">
                    03 · {docKind === 'resume' ? 'Key Production Projects' : 'Selected Projects & Systems'}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
                    {(docKind === 'resume' ? data.projects.slice(0, 4) : data.projects).map((proj, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-hairline/80 bg-canvas/55 p-3 space-y-1"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
                          <span className="truncate">{proj.title}</span>
                          <span className="font-mono text-[10px] tabular-nums text-accent shrink-0">
                            {proj.year}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink/80 leading-snug">{proj.summary}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.education.length > 0 ? (
                <section className="space-y-2.5">
                  <h2 className="studio-type-mono text-[10px] uppercase tracking-[0.18em] text-accent font-bold border-b border-hairline pb-1">
                    04 · Education
                  </h2>
                  <div className="space-y-2 pt-0.5">
                    {data.education.map((edu, i) => (
                      <div key={i} className="flex items-baseline justify-between gap-3 text-xs">
                        <span>
                          <strong>{edu.qualification}</strong> — {edu.institution}
                          {edu.field ? ` (${edu.field})` : ''}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-ink-muted shrink-0">
                          {edu.period}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {data.skills.length > 0 ? (
                <section className="space-y-2">
                  <h2 className="studio-type-mono text-[10px] uppercase tracking-[0.18em] text-accent font-bold border-b border-hairline pb-1">
                    05 · Core Competencies
                  </h2>
                  <div className="space-y-1.5 text-xs pt-0.5">
                    {data.skills.map((grp, i) => (
                      <p key={i} className="leading-relaxed">
                        <strong className="uppercase font-mono text-[10px] text-accent mr-2">
                          {grp.group}:
                        </strong>
                        <span className="text-ink/85">{grp.items.join(' · ')}</span>
                      </p>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            <footer className="border-t border-hairline pt-3 flex items-center justify-between text-[10px] font-mono text-ink-muted">
              <span>{data.name.toUpperCase()} · {docKind === 'cv' ? 'CV' : 'RESUME'}</span>
              <span>DIN A4 · {data.website.replace(/^https?:\/\//, '')}</span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
