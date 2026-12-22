'use client';

import { useEffect, useState } from 'react';

export function ReadingProgress() {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setPercent(Math.min(100, Math.max(0, (y / max) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="editorial-reading-bar" aria-hidden="true">
      <div className="editorial-reading-bar-fill" style={{ width: `${percent}%` }} />
    </div>
  );
}
