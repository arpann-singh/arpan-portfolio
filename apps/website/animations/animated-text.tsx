'use client';

import type { ElementType, ReactNode } from 'react';
import { motion } from 'motion/react';
import type { HeroAnimationPreset } from '@studio/shared-types';
import { EASINGS } from '@studio/design-tokens';
import { useMotionSettings } from '@/hooks/use-motion-settings';
import { cn } from '@/lib/cn';
import { splitHeadlineEmphasis } from '@/lib/inline-markup';

export interface AnimatedHeadlineProps {
  as?: 'h1' | 'h2' | undefined;
  size?: 'hero' | 'h1' | 'h2' | undefined;
  headline: string;
  emphasis?: string | null | undefined;
  /** Optional explicit preset; defaults to CMS `heroPreset` from `useMotionSettings()`. */
  preset?: HeroAnimationPreset | undefined;
  className?: string | undefined;
}

const SIZE_CLASSES = {
  hero: 'studio-type-hero font-bold',
  h1: 'studio-type-h1 font-bold',
  h2: 'studio-type-h2 font-semibold',
} as const;

interface TokenizedWord {
  word: string;
  emphasized: boolean;
  trailingSpace: boolean;
}

function tokenizeHeadlineWords(headline: string, emphasis?: string | null): TokenizedWord[] {
  const segments = splitHeadlineEmphasis(headline, emphasis);
  const words: TokenizedWord[] = [];

  for (const segment of segments) {
    const parts = segment.text.split(/(\s+)/);
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i];
      if (!part || /^\s+$/.test(part)) {
        continue;
      }
      const nextPart = parts[i + 1];
      words.push({
        word: part,
        emphasized: segment.emphasized,
        trailingSpace: Boolean(nextPart && /^\s+$/.test(nextPart)),
      });
    }
  }
  return words;
}

/**
 * Accessible typographic reveal supporting CMS presets (`char-cascade`, `line-mask`,
 * `word-stagger`, `static`) while exposing a single natural `aria-label` to screen readers.
 */
export function AnimatedHeadline({
  as = 'h1',
  size = 'hero',
  headline,
  emphasis,
  preset,
  className,
}: AnimatedHeadlineProps) {
  const motionCfg = useMotionSettings();
  const activePreset: HeroAnimationPreset = motionCfg.reducedMotion
    ? 'static'
    : (preset ?? motionCfg.heroPreset);
  const Tag: ElementType = as;

  if (activePreset === 'static') {
    const segments = splitHeadlineEmphasis(headline, emphasis);
    return (
      <Tag className={cn('text-ink text-balance', SIZE_CLASSES[size], className)}>
        {segments.map((segment, index) =>
          segment.emphasized ? (
            <em
              key={index}
              className="font-editorial italic font-medium text-accent tracking-normal pr-[0.04em]"
            >
              {segment.text}
            </em>
          ) : (
            <span key={index}>{segment.text}</span>
          ),
        )}
      </Tag>
    );
  }

  const words = tokenizeHeadlineWords(headline, emphasis);

  if (activePreset === 'line-mask') {
    const segments = splitHeadlineEmphasis(headline, emphasis);
    return (
      <Tag
        aria-label={headline}
        className={cn(
          'text-ink text-balance overflow-hidden pb-[0.08em]',
          SIZE_CLASSES[size],
          className,
        )}
      >
        <motion.span
          aria-hidden="true"
          className="block will-change-transform"
          initial={{ y: '102%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          transition={{
            duration: motionCfg.revealDurationSec,
            ease: EASINGS.expoOut,
          }}
        >
          {segments.map((segment, idx) =>
            segment.emphasized ? (
              <em
                key={idx}
                className="font-editorial italic font-medium text-accent tracking-normal pr-[0.04em]"
              >
                {segment.text}
              </em>
            ) : (
              <span key={idx}>{segment.text}</span>
            ),
          )}
        </motion.span>
      </Tag>
    );
  }

  let glyphCounter = 0;

  return (
    <Tag
      aria-label={headline}
      className={cn('text-ink text-balance', SIZE_CLASSES[size], className)}
    >
      <span aria-hidden="true" className="inline">
        {words.map((token, wordIdx) => {
          const wordContent =
            activePreset === 'char-cascade' ? (
              token.word.split('').map((char, charIdx) => {
                const delay = Math.min(glyphCounter * (motionCfg.staggerStepSec * 0.48), 0.72);
                glyphCounter += 1;
                return (
                  <motion.span
                    key={charIdx}
                    className="inline-block will-change-transform"
                    initial={{ y: '90%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: motionCfg.revealDurationSec * 0.85,
                      delay,
                      ease: EASINGS.expoOut,
                    }}
                  >
                    {char}
                  </motion.span>
                );
              })
            ) : (
              <motion.span
                className="inline-block will-change-transform"
                initial={{ y: '95%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{
                  duration: motionCfg.revealDurationSec,
                  delay: Math.min(wordIdx * motionCfg.staggerStepSec, 0.65),
                  ease: EASINGS.expoOut,
                }}
              >
                {token.word}
              </motion.span>
            );

          return (
            <span key={wordIdx} className="inline">
              <span
                className={cn(
                  'inline-block overflow-hidden align-bottom pb-[0.06em] whitespace-nowrap',
                  token.emphasized &&
                    'font-editorial italic font-medium text-accent tracking-normal pr-[0.04em]',
                )}
              >
                {wordContent}
              </span>
              {token.trailingSpace ? ' ' : null}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}

export interface RevealBlockProps {
  children: ReactNode;
  delay?: number | undefined;
  className?: string | undefined;
}

/**
 * Viewport-activated GPU `transform + opacity` reveal honoring CMS intensity and
 * collapsing cleanly when `prefers-reduced-motion` is enabled.
 */
export function RevealBlock({ children, delay = 0, className }: RevealBlockProps) {
  const motionCfg = useMotionSettings();

  if (motionCfg.revealDurationSec === 0) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={cn('will-change-transform', className)}
      initial={{ opacity: 0, y: motionCfg.revealDistancePx }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: motionCfg.revealDurationSec,
        delay,
        ease: EASINGS.expoOut,
      }}
    >
      {children}
    </motion.div>
  );
}
