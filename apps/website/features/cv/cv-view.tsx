'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Phone,
  Printer,
  Sparkles,
} from 'lucide-react';
import type {
  EducationContent,
  ExperienceContent,
  ProjectContent,
  PublishedItem,
  SkillContent,
} from '@studio/shared-types';
import type { ResolvedSiteShell } from '@/lib/site-defaults';

function formatYm(ym?: string | null): string {
  if (!ym) return 'Present';
  if (/^\d{4}-\d{2}$/.test(ym)) {
    const [year, month] = ym.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mIdx = parseInt(month!, 10) - 1;
    return `${months[mIdx] || month} ${year}`;
  }
  return ym;
}

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

export interface CvViewProps {
  shell: ResolvedSiteShell;
  projects: PublishedItem<ProjectContent>[];
  skills: PublishedItem<SkillContent>[];
  experience: PublishedItem<ExperienceContent>[];
  education: PublishedItem<EducationContent>[];
}

export function CvView({ shell, projects, skills, experience, education }: CvViewProps) {
  const { profile } = shell;
  const [copied, setCopied] = useState(false);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const handleCopyMarkdown = () => {
    const lines = [
      `# ${profile.displayName || 'Arpan Singh'}`,
      `${profile.roleTitle || 'Full-Stack & Flutter Engineer · Cloud & AI Systems · Creative Tech Lead'}`,
      `Location: ${profile.location || 'Bhilai, Chhattisgarh, India'} | Email: ${profile.publicEmail || 'arpans7@outlook.in'} | Phone: +91 79877 55520`,
      `Portfolio: https://arpansingh.studio | GitHub: https://github.com/arpans7 | LinkedIn: https://linkedin.com/in/arpan-singh`,
      '',
      '## SUMMARY',
      profile.shortBio ||
        'Full-Stack and mobile engineer with hands-on expertise across Flutter, Next.js, TypeScript, Cloud Firestore, Python automation, and computer vision. Active tech lead in creative content initiatives, hackathons, and developer conferences.',
      '',
      '## EDUCATION',
      ...education.map(
        (edu) =>
          `- ${edu.qualification} — ${edu.institution} (${formatYm(edu.startDate)} – ${formatYm(edu.endDate)})${edu.field ? ` [Field: ${edu.field}]` : ''}`
      ),
      '',
      '## CORE COMPETENCIES',
      ...skills.map(
        (sk) => `- ${sk.name} (${sk.group.toUpperCase()}) [${sk.kind.toUpperCase()}]`
      ),
      '',
      '## LANDMARK PRODUCTION PROJECTS',
      ...projects.slice(0, 6).map((p) => `- ${p.title} (${p.year}): ${p.summary}`),
      '',
      '## LEADERSHIP & EXPERIENCE',
      ...experience.map(
        (exp) =>
          `- ${exp.role} at ${exp.organization} (${formatYm(exp.startDate)} – ${formatYm(exp.endDate)})${exp.location ? ` [${exp.location}]` : ''}: ${exp.summary || ''}`
      ),
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Group skills by group
  const skillsByGroup = skills.reduce<Record<string, PublishedItem<SkillContent>[]>>(
    (acc, skill) => {
      const grp = (skill.group || 'other').toLowerCase();
      if (!acc[grp]) acc[grp] = [];
      acc[grp].push(skill);
      return acc;
    },
    {}
  );

  return (
    <div className="min-h-screen bg-canvas text-ink selection:bg-accent/20">
      {/* Non-Printable Floating Swiss Action Toolbar */}
      <nav
        aria-label="Resume Actions"
        className="print:hidden sticky top-0 z-50 border-b border-hairline/80 bg-canvas/90 backdrop-blur-md py-3 px-4 sm:px-8"
      >
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-ink/70 hover:text-ink transition-colors font-medium"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>← Back to Portfolio</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-block text-ink/50 text-[11px]">
              [ FORMAT: DIN A4 / US-LETTER · SWISS DRAFTING ]
            </span>

            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-surface/60 px-3 py-1.5 text-xs text-ink hover:border-accent hover:text-accent transition-all shadow-sm"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-500 font-semibold">Copied Markdown</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink text-canvas px-4 py-1.5 text-xs font-semibold hover:opacity-90 transition-all shadow-md active:scale-95"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Resume Sheet Container */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12 print:p-0 print:m-0 print:max-w-none">
        <article className="border border-hairline/80 print:border-none bg-canvas p-8 sm:p-14 shadow-xl print:shadow-none space-y-10">
          {/* Header Block: Monolithic Swiss Typography */}
          <header className="border-b-2 border-ink pb-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono tracking-widest uppercase text-accent font-semibold block mb-1">
                  CURRICULUM VITAE · SPECIMEN 2026
                </span>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight uppercase leading-none font-sans">
                  {profile.displayName || 'Arpan Singh'}
                </h1>
              </div>

              <div className="text-right text-xs font-mono text-ink/80 space-y-0.5">
                <span className="block font-semibold text-ink">
                  {profile.roleTitle || 'Full-Stack & Flutter Engineer · Cloud Systems'}
                </span>
                <span className="block text-ink/60">B.Tech Information Technology (2023–2027)</span>
              </div>
            </div>

            {/* Quick Contact & Telemetry Bar */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-3 text-xs font-mono text-ink/75 border-t border-hairline/70">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-accent" />
                <span>{profile.location || 'Bhilai, Chhattisgarh, India'}</span>
              </span>

              <a
                href={`mailto:${profile.publicEmail || 'arpans7@outlook.in'}`}
                className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
              >
                <Mail className="h-3 w-3 text-accent" />
                <span>{profile.publicEmail || 'arpans7@outlook.in'}</span>
              </a>

              <a
                href="tel:+917987755520"
                className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
              >
                <Phone className="h-3 w-3 text-accent" />
                <span>+91 79877 55520</span>
              </a>

              <a
                href="https://github.com/arpans7"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
              >
                <GithubIcon className="h-3 w-3 text-accent" />
                <span>github.com/arpans7</span>
              </a>

              <a
                href="https://linkedin.com/in/arpan-singh"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-accent transition-colors"
              >
                <LinkedinIcon className="h-3 w-3 text-accent" />
                <span>linkedin.com/in/arpan-singh</span>
              </a>

              <span className="inline-flex items-center gap-1.5 text-accent font-medium">
                <Globe className="h-3 w-3" />
                <span>arpansingh.studio</span>
              </span>
            </div>
          </header>

          {/* Executive Systems Summary */}
          <section className="space-y-2">
            <h2 className="text-xs font-mono uppercase tracking-wider text-ink/50 font-bold border-b border-hairline pb-1">
              01 // Professional Thesis & Systems Profile
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-ink/90 font-sans max-w-4xl text-pretty">
              {profile.shortBio ||
                'Full-Stack and mobile engineer with hands-on expertise across Flutter, Next.js, TypeScript, Cloud Firestore, Python automation, and computer vision. Practical experience architecting distributed cloud backends, high-speed license plate recognition pipelines (Smart India Hackathon), and mission-critical emergency dispatch platforms. Active technical lead in creative content initiatives, hackathons, and developer conferences.'}
            </p>
          </section>

          {/* Two-Column Swiss Grid: Core Competencies vs Education */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 print:grid-cols-12">
            {/* Left Column (5 Cols): Skills & Competencies */}
            <section className="md:col-span-5 print:col-span-5 space-y-6">
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-ink/50 font-bold border-b border-hairline pb-1 mb-3">
                  02 // Technical Skills Matrix
                </h2>

                <div className="space-y-4">
                  {Object.entries(skillsByGroup).map(([group, items]) => (
                    <div key={group} className="space-y-1.5">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-accent block">
                        {group}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {items.map((skill) => (
                          <span
                            key={skill.id}
                            className="inline-flex items-center gap-1 rounded bg-surface/80 border border-hairline px-2 py-0.5 text-xs font-mono text-ink"
                          >
                            <span>{skill.name}</span>
                            {skill.kind === 'tool' && (
                              <span className="text-[9px] text-accent font-bold opacity-75">
                                [TOOL]
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education Block */}
              <div>
                <h2 className="text-xs font-mono uppercase tracking-wider text-ink/50 font-bold border-b border-hairline pb-1 mb-3">
                  03 // Academic Credentials
                </h2>

                <div className="space-y-4">
                  {education.map((edu) => (
                    <div key={edu.id} className="space-y-1 text-xs">
                      <div className="flex items-baseline justify-between font-mono">
                        <span className="font-bold text-ink">{edu.qualification}</span>
                        <span className="text-ink/60 text-[11px]">
                          {formatYm(edu.startDate)} – {formatYm(edu.endDate)}
                        </span>
                      </div>
                      <p className="font-sans text-ink/80">{edu.institution}</p>
                      {edu.field && (
                        <p className="font-mono text-[11px] text-accent">Field: {edu.field}</p>
                      )}
                      {edu.summary && (
                        <p className="font-sans text-ink/70 text-[11px] leading-relaxed">
                          {edu.summary}
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="border-t border-hairline/60 pt-2 text-xs font-mono text-ink/70 space-y-1">
                    <span className="font-semibold text-ink block">Honors & Competitions:</span>
                    <p className="text-[11px]">
                      • Smart India Hackathon (SIH) Internal Selection Top Honors
                    </p>
                    <p className="text-[11px]">
                      • Google Developer Groups (GDG) OnCampus Technical Lead
                    </p>
                    <p className="text-[11px]">• GATE 2027 CSE System Fundamentals Preparation</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column (7 Cols): Landmark Projects & Experience */}
            <div className="md:col-span-7 print:col-span-7 space-y-8">
              {/* Landmark Production Projects */}
              <section className="space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-wider text-ink/50 font-bold border-b border-hairline pb-1">
                  04 // Landmark Production Systems & Projects
                </h2>

                <div className="space-y-4">
                  {projects.slice(0, 5).map((project) => (
                    <div
                      key={project.id}
                      className="border-l-2 border-hairline pl-3 space-y-1 break-inside-avoid"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold font-sans text-ink">
                          {project.title}
                          {project.featured && (
                            <span className="ml-2 text-[10px] font-mono font-medium text-accent uppercase">
                              [Flagship]
                            </span>
                          )}
                        </h3>
                        <span className="text-[11px] font-mono text-ink/60 shrink-0">
                          {project.year || '2026'}
                        </span>
                      </div>

                      <p className="text-xs text-ink/80 font-sans leading-relaxed">
                        {project.summary}
                      </p>

                      {project.tags && project.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {project.tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-mono text-ink/60 bg-surface/50 px-1.5 py-0.2 rounded border border-hairline/40"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Professional Experience */}
              <section className="space-y-4">
                <h2 className="text-xs font-mono uppercase tracking-wider text-ink/50 font-bold border-b border-hairline pb-1">
                  05 // Professional Experience & Technical Leadership
                </h2>

                <div className="space-y-4">
                  {experience.map((exp) => (
                    <div key={exp.id} className="space-y-1 text-xs break-inside-avoid">
                      <div className="flex items-baseline justify-between font-mono">
                        <span className="font-bold text-ink">{exp.role}</span>
                        <span className="text-ink/60 text-[11px]">
                          {formatYm(exp.startDate)} – {formatYm(exp.endDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px] text-accent">
                        <span>{exp.organization}</span>
                        {exp.location && <span>· {exp.location}</span>}
                      </div>
                      {exp.summary && (
                        <p className="font-sans text-ink/80 leading-relaxed text-[11px]">
                          {exp.summary}
                        </p>
                      )}
                      {exp.highlights && exp.highlights.length > 0 && (
                        <ul className="list-disc list-inside text-[11px] text-ink/70 space-y-0.5 pt-0.5">
                          {exp.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Footer Colophon */}
          <footer className="border-t border-hairline pt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono text-ink/50 gap-2">
            <span>ARPAN SINGH · CURRICULUM VITAE · GENERATED FROM REAL-TIME FIRESTORE DATA</span>
            <span>VERIFIED PORTFOLIO · HTTPS://ARPARSINGH.STUDIO</span>
          </footer>
        </article>
      </main>

      {/* Embedded Print Styling */}
      <style jsx global>{`
        @media print {
          @page {
            margin: 0.5in;
            size: A4 portrait;
          }
          body {
            background-color: white !important;
            color: black !important;
          }
          header#top,
          nav,
          aside,
          footer#site-footer,
          [data-cms-toolbar],
          .print\\:hidden {
            display: none !important;
          }
          article {
            border: none !important;
            padding: 0 !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
