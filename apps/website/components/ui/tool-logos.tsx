import type { FC } from 'react';

export type ToolLogoComponent = FC<{ className?: string }>;

/**
 * Clean, high-legibility Outline Logo marks for daily instruments and creative engineering tools.
 * Engineered with transparent fills, crisp strokes, and official brand hues for maximum visibility
 * across both light and dark themes. Zero hardcoded hex codes.
 */

export function FigmaLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="-2 -2 42 61" fill="none" className={className} aria-hidden="true">
      {/* Mid Right Circle */}
      <circle cx="28.5" cy="28.5" r="9.5" stroke="rgb(26, 188, 254)" strokeWidth="3.2" />
      {/* Bottom Left Teardrop */}
      <path
        d="M9.5 38H19V47.5C19 52.7467 14.7467 57 9.5 57C4.25329 57 0 52.7467 0 47.5C0 42.2533 4.25329 38 9.5 38Z"
        stroke="rgb(10, 207, 131)"
        strokeWidth="3.2"
      />
      {/* Top Right */}
      <path
        d="M19 0H28.5C33.7467 0 38 4.25329 38 9.5C38 14.7467 33.7467 19 28.5 19H19V0Z"
        stroke="rgb(255, 114, 98)"
        strokeWidth="3.2"
      />
      {/* Top Left */}
      <path
        d="M19 0V19H9.5C4.25329 19 0 14.7467 0 9.5C0 4.25329 4.25329 0 9.5 0H19Z"
        stroke="rgb(242, 78, 30)"
        strokeWidth="3.2"
      />
      {/* Mid Left */}
      <path
        d="M19 19V38H9.5C4.25329 38 0 33.7467 0 28.5C0 23.2533 4.25329 19 9.5 19H19Z"
        stroke="rgb(162, 89, 255)"
        strokeWidth="3.2"
      />
    </svg>
  );
}

export function NextjsLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 180" fill="none" className={className} aria-hidden="true">
      <circle cx="90" cy="90" r="78" stroke="currentColor" strokeWidth="14" />
      <path
        d="M62 54V126M62 58L122 134M118 54V102"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TypeScriptLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" stroke="rgb(49, 120, 198)" strokeWidth="1.8" />
      <path d="M11 17H9.2V9.6H6.8V8.2H13.4V9.6H11V17Z" fill="rgb(49, 120, 198)" />
      <path
        d="M14.2 14.8C14.5 15.4 15.1 15.8 16.0 15.8C16.8 15.8 17.3 15.4 17.3 14.8C17.3 14.3 16.9 13.9 15.8 13.6C14.5 13.2 13.7 12.6 13.7 11.5C13.7 10.3 14.7 9.5 16.0 9.5C17.1 9.5 17.9 10.1 18.2 10.9L16.7 11.5C16.5 11.1 16.3 10.9 16.0 10.9C15.5 10.9 15.3 11.1 15.3 11.4C15.3 11.8 15.6 12.0 16.5 12.3C17.8 12.7 18.9 13.2 18.9 14.5C18.9 15.8 17.7 16.8 16.0 16.8C14.7 16.8 13.7 16.0 13.3 15.0L14.2 14.8Z"
        fill="rgb(49, 120, 198)"
      />
    </svg>
  );
}

export function TailwindLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.001 4.8c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C13.666 10.618 15.027 12 18.001 12c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C16.336 6.182 14.975 4.8 12.001 4.8zm-6 7.2c-3.2 0-5.2 1.6-6 4.8 1.2-1.6 2.6-2.2 4.2-1.8.913.228 1.565.89 2.288 1.624C4.666 17.818 6.027 19.2 9.001 19.2c3.2 0 5.2-1.6 6-4.8-1.2 1.6-2.6 2.2-4.2 1.8-.913-.228-1.565-.89-2.288-1.624C7.336 13.382 5.975 12 3.001 12h3z"
        stroke="rgb(56, 189, 248)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BlenderLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.54 2.01c-.34.02-.67.14-.94.35L7.96 5.23c-.7.54-.88 1.53-.41 2.27l.18.29-4.85 2.1c-.86.37-1.26 1.37-.89 2.23.37.86 1.37 1.26 2.23.89l4.57-1.98c.32.32.72.56 1.18.7.13.04.26.07.39.09v4.98c0 .94.76 1.7 1.7 1.7s1.7-.76 1.7-1.7v-4.9c.75-.17 1.41-.6 1.85-1.22l4.89 2.45c.84.42 1.87.08 2.29-.76.42-.84.08-1.87-.76-2.29l-4.73-2.37c.07-.36.04-.73-.08-1.09-.34-1.04-1.29-1.75-2.38-1.78l3.19-2.48c.74-.58.87-1.64.29-2.38-.58-.74-1.64-.87-2.38-.29l-3.32 2.58c-.35-.38-.82-.64-1.34-.73-.13-.02-.27-.03-.4-.01z"
        stroke="rgb(234, 118, 0)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.8" stroke="rgb(38, 87, 135)" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="1.1" fill="rgb(38, 87, 135)" />
    </svg>
  );
}

export function AfterEffectsLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" stroke="rgb(120, 110, 240)" strokeWidth="1.8" />
      <path
        d="M5.5 16L8.2 8.5H9.8L12.5 16H11.1L10.4 14.1H7.6L6.9 16H5.5ZM8.0 12.9H10.0L9.0 10.0L8.0 12.9Z"
        fill="rgb(120, 110, 240)"
      />
      <path
        d="M13.2 12.5C13.2 11.3 14.1 10.5 15.3 10.5C16.6 10.5 17.4 11.4 17.4 12.6V12.9H14.5C14.6 13.8 15.2 14.4 16.1 14.4C16.7 14.4 17.2 14.1 17.4 13.7L18.4 14.2C17.9 15.2 17.1 15.6 16.0 15.6C14.3 15.6 13.2 14.4 13.2 12.5ZM16.2 12.0C16.2 11.4 15.8 11.1 15.3 11.1C14.8 11.1 14.5 11.4 14.4 12.0H16.2Z"
        fill="rgb(120, 110, 240)"
      />
    </svg>
  );
}

export function IllustratorLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" stroke="rgb(245, 158, 11)" strokeWidth="1.8" />
      <path
        d="M5.5 16L8.2 8.5H9.8L12.5 16H11.1L10.4 14.1H7.6L6.9 16H5.5ZM8.0 12.9H10.0L9.0 10.0L8.0 12.9Z"
        fill="rgb(245, 158, 11)"
      />
      <circle cx="15.2" cy="9.1" r="0.9" fill="rgb(245, 158, 11)" />
      <rect x="14.5" y="10.8" width="1.4" height="5.2" rx="0.3" fill="rgb(245, 158, 11)" />
    </svg>
  );
}

export function PhotoshopLogo({ className = 'h-5 w-5 sm:h-[21px] sm:w-[21px]' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4.5" stroke="rgb(14, 165, 233)" strokeWidth="1.8" />
      <path
        d="M6 16V8.5H9.2C10.7 8.5 11.8 9.3 11.8 10.7C11.8 12.1 10.7 13.0 9.2 13.0H7.5V16H6ZM7.5 11.7H9.1C9.9 11.7 10.3 11.3 10.3 10.7C10.3 10.1 9.9 9.8 9.1 9.8H7.5V11.7Z"
        fill="rgb(14, 165, 233)"
      />
      <path
        d="M12.8 14.3C13.0 14.9 13.6 15.3 14.5 15.3C15.3 15.3 15.8 14.9 15.8 14.3C15.8 13.7 15.3 13.4 14.3 13.1C13.1 12.7 12.5 12.1 12.5 11.2C12.5 10.1 13.5 9.4 14.7 9.4C16.0 9.4 16.9 10.1 17.0 11.2H15.6C15.5 10.7 15.2 10.4 14.6 10.4C14.0 10.4 13.7 10.7 13.7 11.1C13.7 11.5 14.0 11.8 14.9 12.1C16.1 12.4 17.0 12.9 17.0 14.0C17.0 15.2 15.9 16.1 14.5 16.1C13.0 16.1 12.2 15.3 12.0 14.3H12.8Z"
        fill="rgb(14, 165, 233)"
      />
    </svg>
  );
}

export const TOOL_LOGOS: Record<string, ToolLogoComponent> = {
  Figma: FigmaLogo,
  figma: FigmaLogo,
  'Next.js': NextjsLogo,
  Nextjs: NextjsLogo,
  nextjs: NextjsLogo,
  'Next JS': NextjsLogo,
  TypeScript: TypeScriptLogo,
  typescript: TypeScriptLogo,
  TS: TypeScriptLogo,
  'Tailwind CSS': TailwindLogo,
  Tailwind: TailwindLogo,
  tailwind: TailwindLogo,
  'Blender 3D': BlenderLogo,
  Blender: BlenderLogo,
  blender: BlenderLogo,
  'After Effects': AfterEffectsLogo,
  AfterEffects: AfterEffectsLogo,
  AE: AfterEffectsLogo,
  Illustrator: IllustratorLogo,
  illustrator: IllustratorLogo,
  AI: IllustratorLogo,
  Photoshop: PhotoshopLogo,
  photoshop: PhotoshopLogo,
  PS: PhotoshopLogo,
};
