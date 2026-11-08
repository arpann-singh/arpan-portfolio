'use client';

import { useEffect, useState } from 'react';

export function StudioLiveClock() {
  const [time, setTime] = useState<string>('');

  useEffect(() => {
    function update() {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
      );
    }
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-1.5 studio-type-mono text-[11px] uppercase tracking-wider text-ink-muted">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" />
      <span>STUDIO TIME {time || '12:00:00'}</span>
    </div>
  );
}
