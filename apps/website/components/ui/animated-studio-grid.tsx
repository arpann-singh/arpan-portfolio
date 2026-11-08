'use client';

/**
 * AnimatedStudioGrid:
 * Persistent, slow, continuous architectural Swiss drafting grid background.
 * Traced with hairline borders and smooth diagonal drift across all pages.
 * Adapts dynamically to light and dark theme using CSS custom properties.
 * Pure CSS hardware-accelerated animation, zero JavaScript runtime overhead.
 */
export function AnimatedStudioGrid() {
  return (
    <div
      aria-hidden="true"
      className="studio-ambient-grid"
    />
  );
}
