export type InlineToken =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'em'; value: string }
  | { kind: 'link'; label: string; href: string; external: boolean };

function isSafeInlineHref(rawHref: string): { safe: true; external: boolean } | { safe: false } {
  const trimmed = rawHref.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { safe: true, external: false };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return { safe: true, external: parsed.protocol === 'https:' };
    }
    return { safe: false };
  } catch {
    return { safe: false };
  }
}

const TOKEN_PATTERN = /\*\*([^*]+)\*\*|_([^_]+)_|\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * Tokenises restricted editorial inline syntax (`**bold**`, `_italic_`, `[label](https://...)`)
 * into safe AST nodes rendered as native React elements. Raw HTML and unsafe URI schemes
 * (`javascript:`, `data:`, `//host`) are never interpreted as markup.
 */
export function parseInlineMarkup(input: string): InlineToken[] {
  if (input.length === 0) {
    return [];
  }

  const tokens: InlineToken[] = [];
  let cursor = 0;

  for (const match of input.matchAll(TOKEN_PATTERN)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > cursor) {
      tokens.push({ kind: 'text', value: input.slice(cursor, matchIndex) });
    }

    const [, strongText, emText, linkLabel, linkHref] = match;
    if (strongText !== undefined) {
      tokens.push({ kind: 'strong', value: strongText });
    } else if (emText !== undefined) {
      tokens.push({ kind: 'em', value: emText });
    } else if (linkLabel !== undefined && linkHref !== undefined) {
      const check = isSafeInlineHref(linkHref);
      if (check.safe) {
        tokens.push({
          kind: 'link',
          label: linkLabel,
          href: linkHref.trim(),
          external: check.external,
        });
      } else {
        tokens.push({ kind: 'text', value: match[0] });
      }
    }

    cursor = matchIndex + match[0].length;
  }

  if (cursor < input.length) {
    tokens.push({ kind: 'text', value: input.slice(cursor) });
  }

  return tokens;
}

export interface HeadlineSegment {
  text: string;
  emphasized: boolean;
}

/**
 * Splits a display headline around an optional editorial `emphasis` phrase so the
 * matching substring renders in italic Instrument Serif (`--studio-font-editorial`).
 */
export function splitHeadlineEmphasis(
  headline: string,
  emphasis: string | null | undefined,
): HeadlineSegment[] {
  const needle = emphasis?.trim();
  if (!needle) {
    return [{ text: headline, emphasized: false }];
  }

  const idx = headline.indexOf(needle);
  if (idx === -1) {
    return [{ text: headline, emphasized: false }];
  }

  const segments: HeadlineSegment[] = [];
  if (idx > 0) {
    segments.push({ text: headline.slice(0, idx), emphasized: false });
  }
  segments.push({ text: needle, emphasized: true });
  const after = headline.slice(idx + needle.length);
  if (after.length > 0) {
    segments.push({ text: after, emphasized: false });
  }
  return segments;
}
