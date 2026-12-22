'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  PROJECT_INQUIRY_TYPES,
  type ApiResponse,
  type ContactSettings,
  type ProfileContent,
  type ProjectInquiryType,
} from '@studio/shared-types';
import { contactSubmissionSchema } from '@studio/validation';
import { Container } from '@/components/layout/container';
import { EditorialGrid, GridCell } from '@/components/layout/editorial-grid';
import {
  AvailabilityBadge,
  DisplayHeadline,
  EditorialLead,
  Eyebrow,
  FilterPill,
  StudioButton,
  SurfacePanel,
} from '@/components/ui';
import { TopologicalEdgeBackground } from '@/components/backgrounds';
import { RadioTransmissionIcon } from '@/components/icons/section-icons';

const INQUIRY_LABELS: Record<ProjectInquiryType, string> = {
  'ui-ux': 'UI/UX Design',
  web: 'Web Design',
  branding: 'Branding',
  'graphic-design': 'Graphic Design',
  photography: 'Photography',
  'creative-development': 'Creative Development',
  other: 'General / Other',
};

export interface ContactViewProps {
  profile: ProfileContent;
  contact: ContactSettings;
}

export function ContactView({ profile, contact }: ContactViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [inquiryType, setInquiryType] = useState<ProjectInquiryType | null>(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [formStartedAt, setFormStartedAt] = useState<number>(0);

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setFormStartedAt(Date.now());
  }, []);

  const visibleSocials = profile.socialLinks.filter((link) => link.visible);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const payload = {
      name,
      email,
      subject: subject.trim().length > 0 ? subject : null,
      message,
      inquiryType,
      website: websiteHoneypot,
      formStartedAt: formStartedAt || Date.now(),
    };

    const parsed = contactSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setStatus('error');
      setErrorMessage('Please review the highlighted fields before sending.');
      return;
    }

    setStatus('submitting');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const body = (await response.json()) as ApiResponse<{ received: true }>;
      if (!response.ok || !body.ok) {
        if (!body.ok && body.error.details) {
          const nextErrors: Record<string, string> = {};
          for (const detail of body.error.details) {
            const key = String(detail.path[0] ?? 'form');
            if (!nextErrors[key]) {
              nextErrors[key] = detail.message;
            }
          }
          setFieldErrors(nextErrors);
        }
        setStatus('error');
        setErrorMessage(!body.ok ? body.error.message : 'Unable to send your message right now.');
        return;
      }

      setStatus('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setInquiryType(null);
      setFormStartedAt(Date.now());
    } catch {
      setStatus('error');
      setErrorMessage('Network error while sending your message. Please try again.');
    }
  }

  return (
    <div className="relative overflow-hidden py-12 md:py-20">
      <div className="pointer-events-none select-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <TopologicalEdgeBackground />
      </div>
      <Container className="relative z-1">
        <EditorialGrid className="items-start gap-y-12">
          {/* Left Studio Dispatch Column */}
          <GridCell mobile={4} tablet={8} desktop={5} className="space-y-8">
            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center h-6 w-6 rounded-studio-sm border border-hairline/80 bg-surface/80 text-accent shrink-0 shadow-sm">
                  <RadioTransmissionIcon />
                </span>
                <Eyebrow index="05" withRule>
                  Initiate Dialogue
                </Eyebrow>
              </div>
              <DisplayHeadline as="h1" size="h1" headline={contact.headline} />
              <EditorialLead className="text-ink-muted">{contact.collaborationCta}</EditorialLead>
            </div>

            <div className="space-y-4 border-y border-hairline py-6">
              <AvailabilityBadge
                status={profile.availability.status}
                message={profile.availability.message}
              />
              {contact.responseTimeNote ? (
                <p className="studio-type-small text-ink-muted">{contact.responseTimeNote}</p>
              ) : null}
              {profile.location ? (
                <p className="studio-type-mono uppercase text-ink-muted">
                  Base · {profile.location}
                </p>
              ) : null}
            </div>

            {profile.publicEmail ? (
              <div className="space-y-2">
                <p className="studio-type-mono uppercase text-ink-muted">Direct Mail</p>
                <a
                  href={`mailto:${profile.publicEmail}`}
                  className="inline-flex items-center gap-2 studio-type-h4 font-medium text-ink hover:text-accent transition-colors"
                >
                  <span>{profile.publicEmail}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : null}

            {visibleSocials.length > 0 ? (
              <div className="space-y-3">
                <p className="studio-type-mono uppercase text-ink-muted">Selected Channels</p>
                <ul className="flex flex-wrap gap-3">
                  {visibleSocials.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-studio-pill border border-hairline bg-surface px-4 py-2 studio-type-mono uppercase text-ink hover:border-ink transition-colors"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </GridCell>

          {/* Right Form Column */}
          <GridCell mobile={4} tablet={8} desktop={7}>
            <SurfacePanel tone="surface" padding="lg">
              {!contact.formEnabled ? (
                <div className="space-y-4 py-6">
                  <Eyebrow withRule>Direct Inquiries</Eyebrow>
                  <p className="studio-type-body text-ink-muted">
                    The studio contact form is temporarily paused while current commissions are
                    underway.
                    {profile.publicEmail ? ` Reach out directly at ${profile.publicEmail}.` : ''}
                  </p>
                </div>
              ) : status === 'success' ? (
                <div role="status" aria-live="polite" className="space-y-5 py-8">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-studio-pill bg-accent/15 text-accent">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="studio-type-h2 font-semibold text-ink">
                    Message received by the studio.
                  </h2>
                  <p className="studio-type-body text-ink-muted max-w-[50ch]">
                    Thank you for reaching out. Your inquiry has been logged and will be reviewed
                    directly.
                  </p>
                  <StudioButton tone="secondary" onClick={() => setStatus('idle')}>
                    Send Another Note
                  </StudioButton>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  {/* Studio Postcard Dispatch Header + Urgent Stamp Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                    <div>
                      <span className="editorial-script text-xl leading-none block">
                        studio postcard
                      </span>
                      <span className="studio-type-mono text-[11px] uppercase tracking-wider text-ink-muted">
                        Direct Commission Dispatch
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsUrgent((prev) => !prev)}
                      className={`rounded-full border px-3.5 py-1 studio-type-mono text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                        isUrgent
                          ? 'border-accent bg-accent/15 text-accent font-semibold'
                          : 'border-hairline text-ink-muted hover:text-ink'
                      }`}
                    >
                      {isUrgent ? '★ Stamp: Urgent' : 'Stamp: Standard'}
                    </button>
                  </div>

                  {/* Discipline selector */}
                  <fieldset className="space-y-3">
                    <legend className="studio-type-mono uppercase text-ink-muted">
                      Project Discipline (Optional)
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {PROJECT_INQUIRY_TYPES.map((type) => (
                        <FilterPill
                          key={type}
                          active={inquiryType === type}
                          onSelect={() => setInquiryType((prev) => (prev === type ? null : type))}
                        >
                          {INQUIRY_LABELS[type]}
                        </FilterPill>
                      ))}
                    </div>
                  </fieldset>

                  {/* Honeypot field hidden from assistive tech and human visitors */}
                  <div aria-hidden="true" className="sr-only">
                    <label htmlFor="studio-website-field">Website</label>
                    <input
                      id="studio-website-field"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteHoneypot}
                      onChange={(e) => setWebsiteHoneypot(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label
                        htmlFor="contact-name"
                        className="block studio-type-mono uppercase text-ink-muted"
                      >
                        Name *
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        maxLength={100}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.name)}
                        className="w-full rounded-studio-md border border-hairline bg-canvas px-4 py-3 studio-type-body text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
                        placeholder="Your name"
                      />
                      {fieldErrors.name ? (
                        <p className="studio-type-small text-status-danger">{fieldErrors.name}</p>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <label
                        htmlFor="contact-email"
                        className="block studio-type-mono uppercase text-ink-muted"
                      >
                        Email *
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        required
                        maxLength={160}
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        aria-invalid={Boolean(fieldErrors.email)}
                        className="w-full rounded-studio-md border border-hairline bg-canvas px-4 py-3 studio-type-body text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
                        placeholder="you@domain.com"
                      />
                      {fieldErrors.email ? (
                        <p className="studio-type-small text-status-danger">{fieldErrors.email}</p>
                      ) : null}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="contact-subject"
                      className="block studio-type-mono uppercase text-ink-muted"
                    >
                      Subject (Optional)
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      maxLength={140}
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full rounded-studio-md border border-hairline bg-canvas px-4 py-3 studio-type-body text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
                      placeholder="Product launch, brand identity, creative engineering…"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="contact-message"
                        className="block studio-type-mono uppercase text-ink-muted"
                      >
                        Project Brief / Message *
                      </label>
                      <span className="studio-type-mono text-ink-muted/75 tabular-nums">
                        {message.length} / 4000
                      </span>
                    </div>
                    <textarea
                      id="contact-message"
                      name="message"
                      required
                      rows={6}
                      maxLength={4000}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      aria-invalid={Boolean(fieldErrors.message)}
                      className="w-full rounded-studio-md border border-hairline bg-canvas px-4 py-3 studio-type-body text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none resize-y"
                      placeholder="Share context, goals, rough timeline, or what you would like to build together."
                    />
                    {fieldErrors.message ? (
                      <p className="studio-type-small text-status-danger">{fieldErrors.message}</p>
                    ) : null}
                  </div>

                  {errorMessage ? (
                    <div
                      role="alert"
                      className="rounded-studio-md border border-status-danger/50 bg-surface-elevated px-4 py-3 studio-type-small text-status-danger"
                    >
                      {errorMessage}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <p className="studio-type-mono uppercase text-ink-muted">
                      Protected against automated spam
                    </p>
                    <StudioButton
                      type="submit"
                      tone="primary"
                      size="lg"
                      magnetic
                      withArrow
                      disabled={status === 'submitting'}
                    >
                      {status === 'submitting' ? 'Sending Dispatch…' : 'Send Message'}
                    </StudioButton>
                  </div>
                </form>
              )}
            </SurfacePanel>
          </GridCell>
        </EditorialGrid>
      </Container>
    </div>
  );
}
