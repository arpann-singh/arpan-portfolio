'use client';

import { useEffect } from 'react';
import { STUDIO_DARK_COLORS } from '@studio/design-tokens';

export interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Top-level fallback error boundary for the entire application.
 * Replaces the root layout if RootLayout fails to render, defining its own
 * minimal, semantic HTML shell with fallback inline typography and reset controls.
 */
export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('Fatal Global Layout Error caught by boundary:', error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Studio Interruption — Creative Portfolio</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        style={{
          margin: 0,
          padding: '4rem 1.5rem',
          backgroundColor: STUDIO_DARK_COLORS.background,
          color: STUDIO_DARK_COLORS.textPrimary,
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: '36rem', width: '100%' }}>
          <p
            style={{
              fontFamily: 'monospace',
              fontSize: '0.8125rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: STUDIO_DARK_COLORS.accent,
              marginBottom: '1rem',
            }}
          >
            System Recovery / 500
          </p>
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: '-0.02em',
              margin: '0 0 1rem 0',
            }}
          >
            The studio experience could not be loaded.
          </h1>
          <p
            style={{
              fontSize: '1rem',
              lineHeight: 1.6,
              color: STUDIO_DARK_COLORS.textSecondary,
              marginBottom: '2rem',
            }}
          >
            A fatal initialization error occurred in the primary layout. Please try refreshing the
            application.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: STUDIO_DARK_COLORS.accent,
              color: STUDIO_DARK_COLORS.background,
              border: 'none',
              borderRadius: '9999px',
              padding: '0.75rem 1.5rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
